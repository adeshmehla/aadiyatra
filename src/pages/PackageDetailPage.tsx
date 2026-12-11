import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { PACKAGES, PackageItem, calculatePackagePrice } from '../data/packages';
import { REGIONS, checkSeasonalNotice } from '../data/destinations';
import { SITE_CONFIG } from '../config/site';
import { getHotelsForDestination } from '../data/hotels';
import {
  fetchApprovedHotelsByDestination,
  fetchServerHotelPrice,
  PublicHotel,
  ServerHotelPriceResult,
} from '../lib/hotels';
import { getItineraryForPackage } from '../data/itineraries';
import {
  VEHICLE_OPTIONS,
  MEAL_PLANS,
  AVAILABLE_ADDONS,
  PackageSelectionState,
} from '../data/customization';
import { PackageGallery } from '../components/PackageGallery';
import { SearchPill } from '../components/SearchPill';
import { SearchSheet } from '../components/SearchSheet';
import { HotelSelectorSection } from '../components/HotelSelectorSection';
import { ItinerarySection } from '../components/ItinerarySection';
import { CustomizationModules } from '../components/CustomizationModules';
import { PricingBookingPanel, PriceBreakdownItem, StaySidebarItem } from '../components/PricingBookingPanel';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { usePageSeo } from '../lib/seo';

const STORAGE_KEY_PREFIX = 'aadiyatra_package_custom_';

export const PackageDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();

  // 1. Locate Package Data (handle optional trailing slash gracefully)
  const cleanSlug = slug ? slug.replace(/\/+$/, '') : '';
  const pkg: PackageItem | undefined = useMemo(() => {
    return PACKAGES.find(p => p.slug === cleanSlug);
  }, [cleanSlug]);

  usePageSeo({
    title: pkg ? `${pkg.name} | Rawaana New Delhi` : 'Tour Package | Rawaana New Delhi',
    description: pkg
      ? `${pkg.duration} private cab and hotel tour (${pkg.route}). Starting from Delhi/Chandigarh/Haridwar with clear inclusions and customisable stays.`
      : 'Customise Himachal Pradesh & Uttarakhand tour packages with private cabs and stays from New Delhi & Chandigarh.',
    canonicalPath: pkg ? `/package/${pkg.slug}` : '/packages',
  });

  // Reactive URL search params
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);

  // Search Sheet Modal state (for clicking the SearchPill in header)
  const [isSearchSheetOpen, setIsSearchSheetOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('overview-section');

  // DB-backed approved hotels + server pricing per destination
  const [hotelsByDest, setHotelsByDest] = useState<
    Record<string, { hotels: PublicHotel[]; usesDatabase: boolean; loading?: boolean }>
  >({});
  const [unapprovedWarnings, setUnapprovedWarnings] = useState<Record<string, string>>({});
  const [serverPricesByDest, setServerPricesByDest] = useState<
    Record<string, ServerHotelPriceResult | null>
  >({});

  // 2. Parse Stage 2 Parameters with safe fallbacks
  const regionParam = searchParams.get('region') || (pkg?.regions[0] || 'himachal');
  const destString = searchParams.get('dest') || (pkg?.destinations.join(',') || '');
  const destArray = useMemo(() => (destString ? destString.split(',').filter(Boolean) : pkg?.destinations || []), [destString, pkg]);
  const fromParam = searchParams.get('from') || 'delhi';
  const dateParam = searchParams.get('date') || '';
  const flexParam = searchParams.get('flex') === '1';
  const adultsParam = Math.max(1, parseInt(searchParams.get('adults') || '2', 10));
  const childrenParam = Math.max(0, parseInt(searchParams.get('children') || '0', 10));
  const roomsParam = Math.max(1, parseInt(searchParams.get('rooms') || '1', 10));
  const durationParam = searchParams.get('duration') || (pkg?.durationCategory || '6-8');

  // 3. Selection State Initializer (Reading URL params or safe defaults)
  const [selection, setSelection] = useState<PackageSelectionState>(() => {
    // Determine default comfort
    const comfortParam = (searchParams.get('comfort') as any) || 'comfort';
    const sameParam = searchParams.get('same') !== '0';
    const cabParam = searchParams.get('cab') || 'sedan';
    const pickupParam = searchParams.get('pickup') || fromParam;
    const dropParam = pickupParam;
    const mealParam = (searchParams.get('meal') as any) || 'breakfast-dinner';
    const addonsParam = searchParams.get('addons') ? searchParams.get('addons')!.split(',').filter(Boolean) : [];
    const extraNightsParam = parseInt(searchParams.get('nights') || '0', 10);

    // Initial hotels mapping
    const hotelsMap: Record<string, { hotelId: string; roomId: string }> = {};
    const relevantDests = pkg?.destinations || ['shimla', 'manali'];

    relevantDests.forEach(d => {
      const urlHotel = searchParams.get(`hotel_${d}`);
      const urlRoom = searchParams.get(`room_${d}`);
      const destHotels = getHotelsForDestination(d);

      let targetHotel = destHotels[0];
      if (urlHotel) {
        targetHotel = destHotels.find(h => h.id === urlHotel) || destHotels[0];
      } else if (comfortParam === 'premium') {
        targetHotel = destHotels.find(h => h.comfort === 'premium') || destHotels[0];
      } else if (comfortParam === 'luxury') {
        targetHotel = destHotels.find(h => h.comfort === 'luxury') || destHotels[0];
      }

      hotelsMap[d] = {
        hotelId: targetHotel.id,
        roomId: urlRoom && targetHotel.rooms.some(r => r.id === urlRoom) ? urlRoom : targetHotel.rooms[0].id,
      };
    });

    return {
      slug: slug || '',
      search: {
        region: regionParam,
        dest: destArray,
        from: fromParam,
        date: dateParam,
        flex: flexParam,
        adults: adultsParam,
        children: childrenParam,
        rooms: roomsParam,
        duration: durationParam,
      },
      hotels: hotelsMap,
      sameComfortAcrossAll: sameParam,
      comfortPreference: comfortParam,
      cab: { vehicleId: cabParam },
      pickup: pickupParam,
      drop: dropParam,
      meal: mealParam,
      addons: addonsParam,
      extraNights: extraNightsParam,
    };
  });

  // 4. URL Synchronization: Update URL query params with replaceState without pushing history
  const syncSelectionToUrl = useCallback(
    (newSelection: PackageSelectionState) => {
      const next = new URLSearchParams(location.search);

      // Core stage 2 params
      next.set('region', newSelection.search.region);
      if (newSelection.search.dest.length > 0) next.set('dest', newSelection.search.dest.join(','));
      next.set('from', newSelection.search.from);
      if (newSelection.search.date) next.set('date', newSelection.search.date);
      next.set('flex', newSelection.search.flex ? '1' : '0');
      next.set('adults', String(newSelection.search.adults));
      next.set('children', String(newSelection.search.children));
      next.set('rooms', String(newSelection.search.rooms));
      next.set('duration', newSelection.search.duration);

      // Customisation selection params
      next.set('comfort', newSelection.comfortPreference);
      next.set('same', newSelection.sameComfortAcrossAll ? '1' : '0');
      next.set('cab', newSelection.cab.vehicleId);
      next.set('pickup', newSelection.pickup);
      next.set('drop', newSelection.drop);
      next.set('meal', newSelection.meal);
      if (newSelection.addons.length > 0) {
        next.set('addons', newSelection.addons.join(','));
      } else {
        next.delete('addons');
      }
      if (newSelection.extraNights > 0) {
        next.set('nights', String(newSelection.extraNights));
      } else {
        next.delete('nights');
      }

      // Hotel & room selections per destination
      Object.entries(newSelection.hotels).forEach(([destId, choice]) => {
        next.set(`hotel_${destId}`, choice.hotelId);
        next.set(`room_${destId}`, choice.roomId);
      });

      const newUrl = `${location.pathname}?${next.toString()}`;
      window.history.replaceState(window.history.state, '', newUrl);

      // Also persist to sessionStorage
      try {
        sessionStorage.setItem(`${STORAGE_KEY_PREFIX}${cleanSlug}`, JSON.stringify(newSelection));
      } catch {
        // Ignored
      }
    },
    [location.pathname, location.search, cleanSlug]
  );

  // Sync state changes to URL
  useEffect(() => {
    syncSelectionToUrl(selection);
  }, [selection, syncSelectionToUrl]);

  // Page title
  useEffect(() => {
    if (pkg) {
      document.title = `${pkg.name} | ${SITE_CONFIG.brandName}`;
    }
  }, [pkg]);

  // Scroll-spy for section jump bar
  useEffect(() => {
    const ids = ['overview-section', 'itinerary', 'hotel-selection', 'vehicle-selection', 'inclusions-section'];
    const handleScrollSpy = () => {
      const scrollPos = window.scrollY + 210;
      let current = 'overview-section';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) {
          current = id;
        }
      }
      setActiveSection(current);
    };
    window.addEventListener('scroll', handleScrollSpy, { passive: true });
    handleScrollSpy();
    return () => window.removeEventListener('scroll', handleScrollSpy);
  }, []);

  const scrollToPackageSection = (id: string) => {
    if (id === 'price-section') {
      const desktopAside = document.getElementById('price-section-desktop');
      if (desktopAside && desktopAside.offsetParent !== null) {
        desktopAside.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveSection('price-section');
        return;
      }
      const mobileSummary = document.getElementById('price-section-mobile');
      if (mobileSummary) {
        mobileSummary.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setActiveSection('price-section');
      }
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSection(id);
    }
  };

  // Helper to allocate nights per destination
  const getNightsAllocatedForDest = useCallback(
    (destId: string): number => {
      if (!pkg) return 2;
      const totalNights = pkg.nights + selection.extraNights;
      if (pkg.destinations.length === 1) return totalNights;
      if (destId === 'manali') return Math.max(2, totalNights - 2);
      if (destId === 'shimla') return 2;
      if (destId === 'kasol') return 2;
      return Math.max(1, Math.floor(totalNights / pkg.destinations.length));
    },
    [pkg, selection.extraNights]
  );

  // Load approved DB hotels (or Demo Categories for non-DB destinations)
  useEffect(() => {
    if (!pkg) return;
    let active = true;
    const initLoading: Record<string, { hotels: PublicHotel[]; usesDatabase: boolean; loading: boolean }> = {};
    pkg.destinations.forEach(d => {
      initLoading[d] = { hotels: [], usesDatabase: false, loading: true };
    });
    setHotelsByDest(initLoading);

    Promise.all(
      pkg.destinations.map(async destId => {
        const result = await fetchApprovedHotelsByDestination(destId);
        return { destId, result };
      })
    ).then(results => {
      if (!active) return;
      const nextMap: Record<string, { hotels: PublicHotel[]; usesDatabase: boolean; loading: boolean }> = {};
      const nextWarnings: Record<string, string> = {};

      results.forEach(({ destId, result }) => {
        nextMap[destId] = {
          hotels: result.hotels,
          usesDatabase: result.usesDatabase,
          loading: false,
        };
      });

      setHotelsByDest(nextMap);

      // Validate currently selected hotels against approved DB list
      setSelection(prev => {
        const updatedHotels = { ...prev.hotels };
        let changed = false;

        results.forEach(({ destId, result }) => {
          if (!result.usesDatabase) return;
          const currentChoice = updatedHotels[destId];
          const urlHotelSlug = searchParams.get(`hotel_${destId}`);
          const targetSlugOrId = urlHotelSlug || currentChoice?.hotelId;

          const matched = result.hotels.find(
            h => h.slug === targetSlugOrId || h.id === targetSlugOrId
          );

          if (!matched) {
            if (urlHotelSlug) {
              nextWarnings[destId] =
                `Selected hotel "${urlHotelSlug}" for ${destId.toUpperCase()} is no longer approved or available. Please choose an approved hotel below.`;
            }
            if (result.hotels[0]) {
              updatedHotels[destId] = { hotelId: result.hotels[0].slug, roomId: 'standard' };
              changed = true;
            }
          } else if (updatedHotels[destId]?.hotelId !== matched.slug) {
            updatedHotels[destId] = { hotelId: matched.slug, roomId: 'standard' };
            changed = true;
          }
        });

        setUnapprovedWarnings(nextWarnings);
        return changed ? { ...prev, hotels: updatedHotels } : prev;
      });
    });

    return () => {
      active = false;
    };
  }, [pkg, searchParams]);

  // Fetch server-computed stay pricing whenever DB-backed hotel or party/dates change
  useEffect(() => {
    if (!pkg) return;
    let active = true;

    const dbDests = pkg.destinations.filter(d => hotelsByDest[d]?.usesDatabase);
    if (dbDests.length === 0) {
      setServerPricesByDest({});
      return;
    }

    const mealParamForServer =
      selection.meal === 'breakfast-dinner'
        ? 'breakfast_dinner'
        : selection.meal === 'breakfast'
        ? 'breakfast'
        : 'room_only';

    Promise.all(
      dbDests.map(async destId => {
        const choice = selection.hotels[destId];
        const approvedList = hotelsByDest[destId]?.hotels || [];
        const matched = approvedList.find(
          h => h.slug === choice?.hotelId || h.id === choice?.hotelId
        );
        if (!matched) return { destId, res: null };

        try {
          const priceRes = await fetchServerHotelPrice({
            hotelSlug: matched.slug,
            nights: getNightsAllocatedForDest(destId),
            rooms: selection.search.rooms,
            adults: selection.search.adults,
            children: selection.search.children,
            mealPlan: mealParamForServer,
            checkInDate: selection.search.date || undefined,
          });
          return { destId, res: priceRes };
        } catch {
          return {
            destId,
            res: {
              status: 'quote_on_request',
              hotelSlug: matched.slug,
              hotelName: matched.name,
              customerStayPrice: null,
              currency: 'INR',
              message: 'Quote on request — unable to reach pricing server.',
            } as ServerHotelPriceResult,
          };
        }
      })
    ).then(entries => {
      if (!active) return;
      const nextPrices: Record<string, ServerHotelPriceResult | null> = {};
      entries.forEach(e => {
        nextPrices[e.destId] = e.res;
      });
      setServerPricesByDest(nextPrices);
    });

    return () => {
      active = false;
    };
  }, [
    pkg,
    hotelsByDest,
    selection.hotels,
    selection.meal,
    selection.search.rooms,
    selection.search.adults,
    selection.search.children,
    selection.search.date,
    getNightsAllocatedForDest,
  ]);

  // 5. Handlers for Customisation Actions
  const handleSelectHotel = (destId: string, hotelId: string, roomId: string) => {
    setUnapprovedWarnings(prev => {
      if (!prev[destId]) return prev;
      const copy = { ...prev };
      delete copy[destId];
      return copy;
    });
    setSelection(prev => {
      const updatedHotels = { ...prev.hotels, [destId]: { hotelId, roomId } };
      return { ...prev, hotels: updatedHotels };
    });
  };

  const handleChangeComfortPreference = (tier: 'comfort' | 'premium' | 'luxury' | 'recommend') => {
    setSelection(prev => {
      const updatedHotels = { ...prev.hotels };
      const relevantDests = pkg?.destinations || ['shimla', 'manali'];

      relevantDests.forEach(d => {
        // Never overwrite individually picked approved DB hotels when toggling demo comfort tiers
        if (hotelsByDest[d]?.usesDatabase) return;

        const destHotels = getHotelsForDestination(d);
        let match = destHotels[0];
        if (tier === 'premium') {
          match = destHotels.find(h => h.comfort === 'premium') || destHotels[0];
        } else if (tier === 'luxury') {
          match = destHotels.find(h => h.comfort === 'luxury') || destHotels[0];
        }
        updatedHotels[d] = {
          hotelId: match.id,
          roomId: match.rooms[0].id,
        };
      });

      return {
        ...prev,
        comfortPreference: tier,
        hotels: updatedHotels,
      };
    });
  };

  const handleToggleSameComfort = (enabled: boolean) => {
    setSelection(prev => ({ ...prev, sameComfortAcrossAll: enabled }));
  };

  const handleSelectVehicle = (vehicleId: string) => {
    setSelection(prev => ({ ...prev, cab: { vehicleId } }));
  };

  const handleSelectMealPlan = (meal: 'room-only' | 'breakfast' | 'breakfast-dinner') => {
    setSelection(prev => ({ ...prev, meal }));
  };

  const handleToggleAddon = (addonId: string) => {
    setSelection(prev => {
      const exists = prev.addons.includes(addonId);
      const updated = exists ? prev.addons.filter(a => a !== addonId) : [...prev.addons, addonId];
      const isExtraNight = addonId === 'extra-night';
      return {
        ...prev,
        addons: updated,
        extraNights: isExtraNight ? (exists ? 0 : 1) : prev.extraNights,
      };
    });
  };

  const scrollToCustomisation = () => {
    const el = document.getElementById('hotel-selection');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // 6. Pricing Math & Cost Breakdown Engine
  const travellersCount = selection.search.adults + selection.search.children;

  const { perPersonPrice, partyTotalPrice, breakdown, manualQuoteNotice } = useMemo(() => {
    if (!pkg) return { perPersonPrice: 0, partyTotalPrice: 0, breakdown: [], manualQuoteNotice: null as string | null };

    const activeDbDests = pkg.destinations.filter(d => hotelsByDest[d]?.usesDatabase);
    const hasDbDestinations = activeDbDests.length > 0;

    // Check if any DB stay returned manual quote / quote on request
    for (const d of activeDbDests) {
      const sp = serverPricesByDest[d];
      if (sp && sp.status !== 'priced') {
        return {
          perPersonPrice: 0,
          partyTotalPrice: 0,
          breakdown: [],
          manualQuoteNotice: sp.message || 'Custom manual quote required for selected hotel dates/occupancy.',
        };
      }
    }

    const chosenVehicle = VEHICLE_OPTIONS.find(v => v.id === selection.cab.vehicleId);
    const chosenMealPlan = MEAL_PLANS.find(m => m.id === selection.meal);
    const childDiscountRate = (pkg.childRule.childDiscountPercent || 50) / 100;
    const weightedGuests = Math.max(1, selection.search.adults + selection.search.children * childDiscountRate);

    if (hasDbDestinations && activeDbDests.every(d => serverPricesByDest[d]?.status === 'priced')) {
      const items: PriceBreakdownItem[] = [];
      let totalParty = 0;

      // 1. Base Cab & Logistics share (per-person cab rate weighted across party)
      const cabPerPerson =
        pkg.cabOnlyPriceTable[selection.pickup] || pkg.cabOnlyPriceTable.delhi || 6500;
      const cabPartyTotal = Math.round(cabPerPerson * weightedGuests);
      totalParty += cabPartyTotal;
      items.push({
        label: `Private Cab Base (${pkg.duration})`,
        amount: Math.round(cabPartyTotal / Math.max(1, travellersCount)),
      });

      // 2. Non-DB Demo destination stays (proportional share if mixed route like Shimla + Manali)
      const nonDbDests = pkg.destinations.filter(d => !hotelsByDest[d]?.usesDatabase);
      if (nonDbDests.length > 0) {
        const nonDbNights = nonDbDests.reduce((sum, d) => sum + getNightsAllocatedForDest(d), 0);
        const totalPkgNights = Math.max(1, pkg.nights + selection.extraNights);
        const fullCalc = calculatePackagePrice(pkg, {
          pickup: selection.pickup,
          comfort: selection.comfortPreference === 'recommend' ? 'comfort' : selection.comfortPreference,
          packageType: 'cab-stay',
          adults: selection.search.adults,
          children: selection.search.children,
          rooms: selection.search.rooms,
        });
        const fullStayShare = Math.max(0, (fullCalc.partyTotal || 0) - cabPartyTotal);
        let demoStayTotal = Math.round(fullStayShare * (nonDbNights / totalPkgNights));

        nonDbDests.forEach(destId => {
          const choice = selection.hotels[destId];
          const destHotels = getHotelsForDestination(destId);
          const chosenHotel = destHotels.find(h => h.id === choice?.hotelId);
          if (chosenHotel) {
            demoStayTotal += Math.round(chosenHotel.priceDiffPerPerson * weightedGuests);
            const chosenRoom = chosenHotel.rooms.find(r => r.id === choice?.roomId);
            if (chosenRoom) {
              demoStayTotal += Math.round(chosenRoom.priceDiffPerPerson * weightedGuests);
            }
          }
        });

        totalParty += demoStayTotal;
        items.push({
          label: `Demo Category Stay (${nonDbDests.map(d => d.toUpperCase()).join(', ')})`,
          amount: Math.round(demoStayTotal / Math.max(1, travellersCount)),
        });
      }

      // 3. DB-Backed Approved Hotels (server-computed stay total, NEVER supplier rates)
      activeDbDests.forEach(destId => {
        const sp = serverPricesByDest[destId]!;
        const stayAmount = sp.customerStayPrice || 0;
        totalParty += stayAmount;
        items.push({
          label: `Verified Stay (${sp.hotelName})`,
          amount: Math.round(stayAmount / Math.max(1, travellersCount)),
        });
      });

      // 4. Vehicle Upgrade
      if (chosenVehicle && chosenVehicle.priceDiffTotal > 0) {
        totalParty += chosenVehicle.priceDiffTotal;
        items.push({
          label: `Cab Upgrade: ${chosenVehicle.category}`,
          amount: Math.round(chosenVehicle.priceDiffTotal / Math.max(1, travellersCount)),
        });
      }

      // 5. Meal Plan Adjustment
      if (chosenMealPlan && chosenMealPlan.perPersonPerDayDiff !== 0) {
        const mealDiffTotal = Math.round(chosenMealPlan.perPersonPerDayDiff * pkg.nights * weightedGuests);
        totalParty += mealDiffTotal;
        items.push({
          label: `Meal Plan: ${chosenMealPlan.name}`,
          amount: Math.round(mealDiffTotal / Math.max(1, travellersCount)),
        });
      }

      // 6. Add-ons
      selection.addons.forEach(addonId => {
        const addon = AVAILABLE_ADDONS.find(a => a.id === addonId);
        if (addon) {
          if (addon.priceFlat) {
            totalParty += addon.priceFlat;
            items.push({
              label: `Add-on: ${addon.name}`,
              amount: Math.round(addon.priceFlat / Math.max(1, travellersCount)),
            });
          } else if (addon.pricePerPerson) {
            const addonTot = Math.round(addon.pricePerPerson * weightedGuests);
            totalParty += addonTot;
            items.push({
              label: `Add-on: ${addon.name}`,
              amount: addon.pricePerPerson,
            });
          }
        }
      });

      return {
        perPersonPrice: Math.round(totalParty / Math.max(1, travellersCount)),
        partyTotalPrice: Math.round(totalParty),
        breakdown: items,
        manualQuoteNotice: null as string | null,
      };
    }

    // Standard demo calculation when no DB destination is loaded
    const baseCalc = calculatePackagePrice(pkg, {
      pickup: selection.pickup,
      comfort: selection.comfortPreference === 'recommend' ? 'comfort' : selection.comfortPreference,
      packageType: 'cab-stay',
      adults: selection.search.adults,
      children: selection.search.children,
      rooms: selection.search.rooms,
    });

    const baselinePerPerson = baseCalc.perPerson || 18500;
    const items: PriceBreakdownItem[] = [
      {
        label: `Base Holiday (${pkg.duration}, Private cab and hotel stays)`,
        amount: baselinePerPerson,
      },
    ];

    let perPersonAdditions = 0;

    // A. Hotel Upgrades (demo destinations)
    let totalHotelDiff = 0;
    Object.entries(selection.hotels).forEach(([destId, choice]) => {
      const destHotels = getHotelsForDestination(destId);
      const chosenHotel = destHotels.find(h => h.id === choice.hotelId);
      if (chosenHotel) {
        totalHotelDiff += chosenHotel.priceDiffPerPerson;
        const chosenRoom = chosenHotel.rooms.find(r => r.id === choice.roomId);
        if (chosenRoom) {
          totalHotelDiff += chosenRoom.priceDiffPerPerson;
        }
      }
    });

    if (totalHotelDiff !== 0) {
      items.push({
        label: 'Selected Hotel & Room Upgrades',
        amount: totalHotelDiff,
      });
      perPersonAdditions += totalHotelDiff;
    }

    // B. Vehicle Upgrade
    if (chosenVehicle && chosenVehicle.priceDiffTotal > 0) {
      const perPaxVehicle = Math.round(chosenVehicle.priceDiffTotal / Math.max(1, travellersCount));
      items.push({
        label: `Cab Upgrade: ${chosenVehicle.category} (+₹${chosenVehicle.priceDiffTotal.toLocaleString('en-IN')} total)`,
        amount: perPaxVehicle,
      });
      perPersonAdditions += perPaxVehicle;
    }

    // C. Meal Plan Adjustment
    if (chosenMealPlan && chosenMealPlan.perPersonPerDayDiff !== 0) {
      const mealDiff = chosenMealPlan.perPersonPerDayDiff * pkg.nights;
      items.push({
        label: `Meal Plan: ${chosenMealPlan.name}`,
        amount: mealDiff,
      });
      perPersonAdditions += mealDiff;
    }

    // D. Add-ons
    selection.addons.forEach(addonId => {
      const addon = AVAILABLE_ADDONS.find(a => a.id === addonId);
      if (addon) {
        if (addon.priceFlat) {
          const perPaxAddon = Math.round(addon.priceFlat / Math.max(1, travellersCount));
          items.push({
            label: `Add-on: ${addon.name}`,
            amount: perPaxAddon,
          });
          perPersonAdditions += perPaxAddon;
        } else if (addon.pricePerPerson) {
          items.push({
            label: `Add-on: ${addon.name}`,
            amount: addon.pricePerPerson,
          });
          perPersonAdditions += addon.pricePerPerson;
        }
      }
    });

    const finalPerPerson = baselinePerPerson + perPersonAdditions;
    const finalPartyTotal = Math.round(
      finalPerPerson * selection.search.adults +
        finalPerPerson * (selection.search.children * childDiscountRate)
    );

    return {
      perPersonPrice: finalPerPerson,
      partyTotalPrice: finalPartyTotal,
      breakdown: items,
      manualQuoteNotice: null as string | null,
    };
  }, [
    pkg,
    selection,
    travellersCount,
    hotelsByDest,
    serverPricesByDest,
    getNightsAllocatedForDest,
  ]);

  // Early exit if package not found
  if (!pkg) {
    return (
      <div className="min-h-screen bg-bg text-text flex flex-col justify-between">
        <div className="container-page py-24 text-center">
          <h1 className="text-3xl font-bold mb-3">Holiday Package Not Found</h1>
          <p className="text-base text-text-2 mb-8">
            The requested package route could not be located.
          </p>
          <Link
            to="/packages"
            className="inline-flex items-center justify-center px-6 min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-semibold"
          >
            ← View All Packages
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  // Gallery photo list (using real photos mapped for this package)
  const galleryImages = [
    { url: '/images/hero-image.jpg', alt: pkg.name },
    { url: '/images/shimla-image.jpg', alt: `${pkg.name} - Mountain View` },
    { url: '/images/manalitown.jpg', alt: `${pkg.name} - Old Manali & Valleys` },
    { url: '/images/kasol-paravati-velly.jpg', alt: `${pkg.name} - Parvati River & Pines` },
    { url: '/images/solang-vally.jpg', alt: `${pkg.name} - Solang Valley Slopes` },
  ];

  // Selected summaries for quote string
  const activeVehicle = VEHICLE_OPTIONS.find(v => v.id === selection.cab.vehicleId)?.name || 'Private Sedan';
  const activeMealPlan = MEAL_PLANS.find(m => m.id === selection.meal)?.name || 'Daily Breakfast';
  const activeHotelSummary = pkg.destinations
    .map(dest => {
      const choice = selection.hotels[dest];
      const entry = hotelsByDest[dest];
      if (entry?.usesDatabase) {
        const dbHotel = entry.hotels.find(h => h.slug === choice?.hotelId || h.id === choice?.hotelId);
        return `${dest.toUpperCase()}: ${dbHotel ? dbHotel.name : 'Select approved hotel'}`;
      }
      const hObj = getHotelsForDestination(dest).find(h => h.id === choice?.hotelId);
      return `${dest.toUpperCase()}: ${hObj?.categoryTierLabel || 'Demo Category Stay'}`;
    })
    .join('; ');

  const stayBreakdown: StaySidebarItem[] = pkg.destinations.map(dest => {
    const destTitle = dest.charAt(0).toUpperCase() + dest.slice(1);
    const choice = selection.hotels[dest];
    const entry = hotelsByDest[dest];
    if (entry?.usesDatabase && entry.hotels.length > 0) {
      const dbHotel =
        entry.hotels.find(h => h.slug === choice?.hotelId || h.id === choice?.hotelId) ||
        entry.hotels[0];
      return {
        destId: dest,
        destTitle,
        isDatabaseBacked: true,
        selectedName: dbHotel.name,
        selectedSlug: dbHotel.slug,
        availableOptions: entry.hotels.map(h => ({ name: h.name, slug: h.slug })),
      };
    }
    const hObj = getHotelsForDestination(dest).find(h => h.id === choice?.hotelId);
    return {
      destId: dest,
      destTitle,
      isDatabaseBacked: false,
      selectedName: hObj?.categoryTierLabel || 'Standard Category Stay',
    };
  });

  const fullCustomSummary = `Cab: ${activeVehicle} | Meals: ${activeMealPlan} | Stays: ${activeHotelSummary}`;
  const travellersSummaryText = `${selection.search.adults} Adults${selection.search.children > 0 ? `, ${selection.search.children} Children` : ''} · ${selection.search.rooms} Room(s)`;

  // Itinerary days
  const itineraryDays = getItineraryForPackage(pkg.slug, pkg.nights + selection.extraNights);

  // Seasonal operational notice
  const seasonalNotice = checkSeasonalNotice(pkg.destinations, selection.search.date);

  // SearchPill labels
  const allDestinationsList = REGIONS.flatMap(r => r.destinations);
  const destNames = pkg.destinations
    .map(id => allDestinationsList.find(d => d.id === id)?.name)
    .filter(Boolean);
  const searchPillDest = destNames.join(', ');
  const searchPillDate = selection.search.flex
    ? 'Flexible dates'
    : selection.search.date
    ? new Date(selection.search.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    : 'Choose date';

  return (
    <div className="min-h-screen w-full bg-bg text-text flex flex-col justify-between">
      {/* ── A. UNIFIED PUBLIC HEADER ──────────────────────────────────────────── */}
      <Header />

      {/* ── B. STICKY SUB-BAR: BACK TO RESULTS + SEARCH PILL + SCROLL-SPY TABS ─ */}
      <div className="sticky top-16 sm:top-20 z-30 bg-white/95 backdrop-blur-md border-b border-line-soft shadow-xs">
        <div className="container-page py-2.5 flex items-center justify-between gap-3">
          <Link
            to={`/packages${location.search}`}
            state={{ restoreScroll: true }}
            className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-btn border border-line hover:border-text text-xs sm:text-sm font-semibold text-text bg-surface hover:bg-white transition-all shrink-0"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span>Back to results</span>
          </Link>

          <div className="flex-1 flex justify-end sm:justify-center max-w-lg min-w-0">
            <SearchPill
              destinationsText={searchPillDest}
              dateText={searchPillDate}
              travellersText={travellersSummaryText}
              onClick={() => setIsSearchSheetOpen(true)}
              className="w-full sm:w-auto"
            />
          </div>

          <div className="hidden lg:block w-[120px]" aria-hidden="true" />
        </div>

        {/* Sticky Section Navigation with Scroll-Spy */}
        <nav
          aria-label="Package sections"
          className="container-page flex items-center gap-5 overflow-x-auto no-scrollbar border-t border-line-soft/70 text-xs sm:text-sm font-semibold"
        >
          {[
            { id: 'overview-section', label: 'Overview' },
            { id: 'itinerary', label: 'Itinerary' },
            { id: 'hotel-selection', label: 'Stays' },
            { id: 'vehicle-selection', label: 'Cab' },
            { id: 'inclusions-section', label: 'Inclusions' },
            { id: 'price-section', label: 'Price' },
          ].map(tab => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToPackageSection(tab.id)}
                className={`py-2.5 border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-2 hover:text-text'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* ── BREADCRUMB ────────────────────────────────────────────────────────── */}
      <div className="border-b border-line-soft bg-surface/30">
        <div className="container-page py-2.5 flex items-center text-xs text-text-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2">
            <Link to="/" className="hover:text-text">Home</Link>
            <span className="text-line">/</span>
            <Link to={`/packages${location.search}`} state={{ restoreScroll: true }} className="hover:text-text">Packages</Link>
            <span className="text-line">/</span>
            <span className="text-text font-semibold truncate max-w-[220px] sm:max-w-md">{pkg.name}</span>
          </nav>
        </div>
      </div>

      {/* ── MAIN CONTENT CONTAINER (2 COLUMNS ON DESKTOP) ────────────────────── */}
      <main id="main" className="container-page py-6 sm:py-10 flex-1 w-full">
        <div id="overview-section" className="scroll-mt-40">
        
        {/* Title, Subtitle and Top Action */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[clamp(2rem,3.5vw,3rem)] font-bold text-text tracking-tight leading-[1.12]">
              {pkg.name}
            </h1>
            <p className="text-base text-text-2 mt-1.5 font-medium">
              {pkg.duration} · {destNames.join(' and ')} · Private cab and hotel stays
            </p>
          </div>

          <div className="shrink-0 pt-1">
            <button
              type="button"
              onClick={scrollToCustomisation}
              className="inline-flex items-center justify-center px-6 min-h-[48px] h-[48px] rounded-btn bg-accent text-white text-base font-semibold hover:bg-accent-hover transition-colors shadow-sh-1 cursor-pointer"
            >
              Customise your trip
            </button>
          </div>
        </div>

        {/* ── B. AIRBNB PHOTO GALLERY & LIGHTBOX ─────────────────────────────── */}
        <div className="mb-10">
          <PackageGallery images={galleryImages} packageName={pkg.name} />
        </div>

        {/* ── QUICK FACTS ROW (With clean line icons) ────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 sm:p-5 rounded-card border border-line-soft bg-surface mb-10 text-xs text-text">
          <div>
            <span className="text-text-2 block font-medium">Duration</span>
            <strong className="text-sm font-bold text-text mt-0.5 block">{pkg.duration}</strong>
          </div>
          <div>
            <span className="text-text-2 block font-medium">Vehicle Included</span>
            <strong className="text-sm font-bold text-text mt-0.5 block">{activeVehicle.split('(')[0]}</strong>
          </div>
          <div>
            <span className="text-text-2 block font-medium">Pickup Options</span>
            <strong className="text-sm font-bold text-text mt-0.5 block capitalize">{pkg.pickups.join(', ')}</strong>
          </div>
          <div>
            <span className="text-text-2 block font-medium">Trip Type</span>
            <strong className="text-sm font-bold text-text mt-0.5 block capitalize">{pkg.tripTypes.join(', ')}</strong>
          </div>
          <div>
            <span className="text-text-2 block font-medium">Ideal For</span>
            <strong className="text-sm font-bold text-text mt-0.5 block">Scenic & Calm Mountain Breaks</strong>
          </div>
        </div>

        {/* ── C. SEASON AND OPERATIONS NOTICE ────────────────────────────────── */}
        {seasonalNotice && (
          <div className="mb-10 p-4 bg-notice-bg border border-notice-line rounded-[12px] flex items-start gap-3 text-sm text-[#5B4710] animate-fade-in shadow-xs">
            <svg className="w-5 h-5 text-[#8C6D15] shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <div className="space-y-1">
              <strong className="font-bold text-[#44350B] block">Mountain Advisory & Seasonal Road Notice</strong>
              <p className="leading-relaxed font-normal">
                {seasonalNotice}
              </p>
            </div>
          </div>
        )}

        {/* ── TWO COLUMN DESKTOP GRID (Left: Itinerary & Customisation; Right: Sticky Price Panel) ── */}
        <div className="flex flex-col lg:flex-row items-start gap-10">
          
          {/* LEFT COLUMN (Content & Selections) */}
          <div className="flex-1 w-full space-y-12">
            
            {/* Pricing Basis & Customise Days/Locations Callout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 sm:p-5 rounded-card border border-notice-line bg-notice-bg text-xs sm:text-sm text-[#5B4710] space-y-1.5">
                <strong className="font-bold text-[#44350B] block">
                  Pickup Pricing Basis &amp; Same Ending Location
                </strong>
                <p className="leading-relaxed">
                  Package prices displayed on this site apply to pickup &amp; same-city drop from{' '}
                  <strong>Delhi or Chandigarh</strong>. Pickups from any other city or state are welcome — your final quote will reflect the adjusted route tariff.
                </p>
              </div>

              <div className="p-4 sm:p-5 rounded-card border border-accent/25 bg-accent/5 text-xs sm:text-sm text-text space-y-2">
                <strong className="font-bold text-accent block">
                  Want Extra Days or Custom Locations?
                </strong>
                <p className="text-text-2 leading-relaxed">
                  You can add extra nights, nearby detours, or new destinations anytime — just call or WhatsApp us and we will tailor this entire itinerary for you.
                </p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <a
                    href={`tel:${SITE_CONFIG.displayPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center px-3 py-1.5 rounded-btn bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors"
                  >
                    Call {SITE_CONFIG.displayPhone}
                  </a>
                  <a
                    href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
                      `Hi ${SITE_CONFIG.brandName}, I want to customize "${pkg.name}" with extra days / locations.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-3 py-1.5 rounded-btn border border-line bg-white text-text text-xs font-semibold hover:border-text transition-colors"
                  >
                    Customize on WhatsApp
                  </a>
                </div>
              </div>
            </div>

            {/* Company Inclusions vs Exclusions & Extra KM Policy */}
            <div id="inclusions-section" className="p-6 rounded-card border border-line-soft bg-surface space-y-5 scroll-mt-40">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line-soft">
                <h3 className="text-base font-bold text-text uppercase tracking-wider">
                  What Company Provides vs Not Included
                </h3>
                <span className="text-xs font-semibold text-accent">
                  Ending Location: Same as Pickup City
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                {/* Included */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-accent">
                    ✓ Provided by Rawaana (Included)
                  </h4>
                  <ul className="space-y-2 text-text leading-relaxed">
                    <li className="flex items-start gap-2">
                      <span className="text-accent font-bold mt-0.5">✓</span>
                      <span>
                        <strong>Verified Stays:</strong> Destinations with partner hotels added on our platform show their real names above &amp; in the Hotels section; other destinations use your chosen category tier (exact hotel name emailed in your confirmed <strong>Itinerary PDF</strong>).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-accent font-bold mt-0.5">✓</span>
                      <span>
                        <strong>Daily Breakfast &amp; Dinner:</strong> Fresh meals at your hotel (default MAP plan; Lunch not included).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-accent font-bold mt-0.5">✓</span>
                      <span>
                        <strong>Private Transport Mentioned:</strong> Dedicated cab from pickup to same-city drop, including <strong>parking at sightseeing locations, highway tolls &amp; interstate taxes</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-accent font-bold mt-0.5">✓</span>
                      <span>
                        <strong>1 Packaged Water Bottle / Person / Day:</strong> Provided daily inside the cab.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-accent font-bold mt-0.5">✓</span>
                      <span>
                        <strong>Driver-cum-Trip Coordinator:</strong> Covers and assists at every sightseeing point (Mall Road drops, temples, viewpoints). Dedicated specialist guides inside sites can be hired directly by guests at their own cost.
                      </span>
                    </li>
                  </ul>
                </div>

                {/* Not Included */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-danger">
                    ✕ Not Included (Direct Guest Expense)
                  </h4>
                  <ul className="space-y-2 text-text-2 leading-relaxed">
                    <li className="flex items-start gap-2">
                      <span className="text-danger font-bold mt-0.5">✕</span>
                      <span>
                        <strong>Lunch &amp; Daytime Café Meals:</strong> Lunch is not included in the package.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-danger font-bold mt-0.5">✕</span>
                      <span>
                        <strong>Entry Tickets &amp; Special Passes:</strong> No tickets provided for monasteries, museums, monuments, temples, cable cars, or special NGT permits.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-danger font-bold mt-0.5">✕</span>
                      <span>
                        <strong>Adventure &amp; Optional Activities:</strong> Paragliding, rafting, skiing, pony rides, etc. are paid directly on spot.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-danger font-bold mt-0.5">✕</span>
                      <span>
                        <strong>Specialist Tour Guides:</strong> Optional walking/monument guides are self-paid by guests.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-danger font-bold mt-0.5">✕</span>
                      <span>
                        <strong>Extra KM Outside Itinerary:</strong> Billed per KM depending on vehicle:{' '}
                        <strong className="text-text">
                          Sedan ₹12/km · MUV/SUV ₹15/km · Innova ₹19/km · Tempo ₹28/km
                        </strong>{' '}
                        (Selected cab: ₹{VEHICLE_OPTIONS.find(v => v.id === selection.cab.vehicleId)?.extraKmRate ?? 12}/km).
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Important Activity & Operational Notes */}
              <div className="p-4 rounded-input bg-white border border-line-soft text-xs text-text-2 space-y-1.5">
                <strong className="text-text uppercase tracking-wider block">
                  Important Activity &amp; Weather Notes
                </strong>
                <p className="leading-relaxed">
                  {pkg.slug === 'dharamshala-bir-khajjiar'
                    ? 'Bir Billing Paragliding Note: Tandem flights strictly depend on live wind direction, weather clearance, and local authority permissions. Flights may close without prior notice; Rawaana is not responsible for weather cancellations or third-party operator refunds.'
                    : 'Weather & Activity Dependency: Adventure activities (such as Bir Billing paragliding, Solang snow sports/ropeway, Rishikesh rafting, or high-altitude passes) depend strictly on daily weather, wind speed, and government orders. If closed or halted due to weather, the company is not responsible for activity closures or refunds.'}
                </p>
              </div>
            </div>

            {/* D. Day-by-Day Expandable Itinerary */}
            <ItinerarySection
              days={itineraryDays}
              currentMealPlan={selection.meal}
              extraNightsCount={selection.extraNights}
            />

            {/* E. Hotel Selection by Destination */}
            <HotelSelectorSection
              destinations={pkg.destinations}
              hotelsByDest={hotelsByDest}
              selectedHotels={selection.hotels}
              unapprovedWarnings={unapprovedWarnings}
              serverPricesByDest={serverPricesByDest}
              onSelectHotel={handleSelectHotel}
              comfortPreference={selection.comfortPreference}
              onChangeComfortPreference={handleChangeComfortPreference}
              sameComfortAcrossAll={selection.sameComfortAcrossAll}
              onToggleSameComfort={handleToggleSameComfort}
              currentMealPlanName={activeMealPlan}
            />

            {/* Cab, Pickup/Drop, Meals & Add-ons */}
            <CustomizationModules
              selectedVehicleId={selection.cab.vehicleId}
              onSelectVehicle={handleSelectVehicle}
              selectedMealPlan={selection.meal}
              onSelectMealPlan={handleSelectMealPlan}
              selectedAddons={selection.addons}
              onToggleAddon={handleToggleAddon}
              pickupCity={selection.pickup}
              onChangePickup={c => setSelection(prev => ({ ...prev, pickup: c, drop: c }))}
              dropCity={selection.pickup}
              onChangeDrop={c => setSelection(prev => ({ ...prev, pickup: c, drop: c }))}
              availablePickups={pkg.pickups}
              travellersCount={travellersCount}
            />

          </div>

          {/* RIGHT COLUMN (Sticky Booking & Price Panel on Desktop, Fixed Bottom on Mobile) */}
          <PricingBookingPanel
            packageName={pkg.name}
            durationText={pkg.duration}
            perPersonPrice={perPersonPrice}
            partyTotalPrice={partyTotalPrice}
            manualQuoteNotice={manualQuoteNotice}
            travellersSummary={travellersSummaryText}
            travelDate={selection.search.date}
            pickupCity={selection.pickup}
            dropCity={selection.pickup}
            vehicleName={activeVehicle}
            mealPlanName={activeMealPlan}
            hotelSummary={activeHotelSummary}
            stayBreakdown={stayBreakdown}
            onSelectPlatformHotel={(destId, hotelSlug) =>
              handleSelectHotel(destId, hotelSlug, 'standard')
            }
            breakdown={breakdown}
            selectedSummary={fullCustomSummary}
            onScrollToCustomise={scrollToCustomisation}
          />

        </div>
        </div>
      </main>

      {/* ── SEARCH SHEET FOR MODIFYING BASE SEARCH FROM PILL ─────────────────── */}
      <SearchSheet
        isOpen={isSearchSheetOpen}
        onClose={() => setIsSearchSheetOpen(false)}
        initialValues={{
          region: selection.search.region as any,
          destinations: selection.search.dest,
          from: selection.search.from,
          date: selection.search.date,
          flex: selection.search.flex,
          adults: selection.search.adults,
          children: selection.search.children,
          rooms: selection.search.rooms,
          duration: selection.search.duration,
        }}
        onApplySearch={updated => {
          setSelection(prev => ({
            ...prev,
            search: {
              ...prev.search,
              region: updated.region,
              dest: updated.destinations,
              from: updated.from,
              date: updated.date,
              flex: updated.flex,
              adults: updated.adults,
              children: updated.children,
              rooms: updated.rooms,
              duration: updated.duration,
            },
            pickup: updated.from,
            drop: updated.from,
          }));
        }}
      />

      {/* Footer */}
      <Footer />

    </div>
  );
};

export default PackageDetailPage;
