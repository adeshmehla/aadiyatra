import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { PACKAGES, PackageItem, calculatePackagePrice } from '../data/packages';
import { REGIONS, checkSeasonalNotice } from '../data/destinations';
import { SITE_CONFIG } from '../config/site';
import { getHotelsForDestination } from '../data/hotels';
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
import { PricingBookingPanel, PriceBreakdownItem } from '../components/PricingBookingPanel';
import { Footer } from '../components/Footer';

const STORAGE_KEY_PREFIX = 'aadiyatra_package_custom_';

export const PackageDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();

  // 1. Locate Package Data (handle optional trailing slash gracefully)
  const cleanSlug = slug ? slug.replace(/\/+$/, '') : '';
  const pkg: PackageItem | undefined = useMemo(() => {
    return PACKAGES.find(p => p.slug === cleanSlug);
  }, [cleanSlug]);

  // Reactive URL search params
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);

  // Search Sheet Modal state (for clicking the SearchPill in header)
  const [isSearchSheetOpen, setIsSearchSheetOpen] = useState(false);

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
    const dropParam = searchParams.get('drop') || fromParam;
    const mealParam = (searchParams.get('meal') as any) || 'breakfast';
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

  // 5. Handlers for Customisation Actions
  const handleSelectHotel = (destId: string, hotelId: string, roomId: string) => {
    setSelection(prev => {
      const updatedHotels = { ...prev.hotels, [destId]: { hotelId, roomId } };
      return { ...prev, hotels: updatedHotels };
    });
  };

  const handleChangeComfortPreference = (tier: 'comfort' | 'premium' | 'luxury' | 'recommend') => {
    setSelection(prev => {
      const updatedHotels: Record<string, { hotelId: string; roomId: string }> = {};
      const relevantDests = pkg?.destinations || ['shimla', 'manali'];

      relevantDests.forEach(d => {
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

  const { perPersonPrice, partyTotalPrice, breakdown } = useMemo(() => {
    if (!pkg) return { perPersonPrice: 0, partyTotalPrice: 0, breakdown: [] };

    // Baseline calculation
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
        label: `Base Holiday (${pkg.duration}, private cab & vetted stays)`,
        amount: baselinePerPerson,
      },
    ];

    let perPersonAdditions = 0;
    let flatAdditions = 0;

    // A. Hotel Upgrades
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
    const chosenVehicle = VEHICLE_OPTIONS.find(v => v.id === selection.cab.vehicleId);
    if (chosenVehicle && chosenVehicle.priceDiffTotal > 0) {
      const perPaxVehicle = Math.round(chosenVehicle.priceDiffTotal / Math.max(1, travellersCount));
      items.push({
        label: `Cab Upgrade: ${chosenVehicle.category} (+₹${chosenVehicle.priceDiffTotal.toLocaleString('en-IN')} total)`,
        amount: perPaxVehicle,
      });
      perPersonAdditions += perPaxVehicle;
    }

    // C. Meal Plan Adjustment
    const chosenMealPlan = MEAL_PLANS.find(m => m.id === selection.meal);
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
          flatAdditions += addon.priceFlat;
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
    
    // Child discount
    const childDiscountRate = (pkg.childRule.childDiscountPercent || 50) / 100;
    const finalPartyTotal = Math.round(
      finalPerPerson * selection.search.adults +
      finalPerPerson * (selection.search.children * childDiscountRate)
    );

    return {
      perPersonPrice: finalPerPerson,
      partyTotalPrice: finalPartyTotal,
      breakdown: items,
    };
  }, [pkg, selection, travellersCount]);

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
  const activeHotelSummary = Object.keys(selection.hotels)
    .map(dest => {
      const choice = selection.hotels[dest];
      const hObj = getHotelsForDestination(dest).find(h => h.id === choice.hotelId);
      return `${dest.toUpperCase()}: ${hObj?.name || 'Standard'}`;
    })
    .join('; ');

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
    <div className="min-h-screen bg-bg text-text flex flex-col justify-between">
      
      {/* ── A. HEADER (Stage 2 Reused with Search Pill) ───────────────────────── */}
      <header className="sticky top-0 z-40 bg-white border-b border-line-soft">
        <div className="container-page h-16 sm:h-20 flex items-center justify-between gap-3">
          
          {/* Left: Home / Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={`/packages${location.search}`}
              className="inline-flex items-center gap-1.5 px-3 min-h-[40px] h-[40px] sm:min-h-[44px] sm:h-[44px] rounded-btn border border-line hover:border-text text-sm font-semibold text-text bg-surface/80 hover:bg-surface transition-all cursor-pointer shadow-xs"
              title="Return to search results"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span className="hidden sm:inline">Results</span>
            </Link>

            <Link
              to="/"
              className="hidden md:flex items-center gap-2 text-text font-bold text-lg tracking-tight group rounded-md"
              aria-label={`${SITE_CONFIG.brandName} Home`}
            >
              <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 text-accent transition-colors group-hover:bg-accent/15">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m8 3 4 8 5-5 5 15H2L8 3z"/>
                </svg>
              </span>
              <span className="font-extrabold tracking-tight text-text">
                {SITE_CONFIG.brandName}
              </span>
            </Link>
          </div>

          {/* Centre: Search Pill Triggering Search Sheet */}
          <div className="flex-1 flex justify-center max-w-lg min-w-0">
            <SearchPill
              destinationsText={searchPillDest}
              dateText={searchPillDate}
              travellersText={travellersSummaryText}
              onClick={() => setIsSearchSheetOpen(true)}
              className="w-full sm:w-auto"
            />
          </div>

          {/* Right: Help on WhatsApp */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
                `Hi ${SITE_CONFIG.brandName}, I'm looking at ${pkg.name}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 min-h-[40px] h-[40px] sm:min-h-[44px] sm:h-[44px] rounded-btn border border-line-soft text-sm font-semibold hover:border-text transition-colors bg-white"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-accent">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              <span className="hidden sm:inline">Help</span>
            </a>
          </div>

        </div>
      </header>

      {/* ── BREADCRUMB & PRESERVED RESULTS LINK ───────────────────────────────── */}
      <div className="border-b border-line-soft bg-surface/30">
        <div className="container-page py-2.5 flex items-center justify-between text-xs text-text-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2">
            <Link to="/" className="hover:text-text">Home</Link>
            <span className="text-line">/</span>
            <Link to={`/packages${location.search}`} className="hover:text-text">Packages</Link>
            <span className="text-line">/</span>
            <span className="text-text font-semibold truncate max-w-[200px] sm:max-w-md">{pkg.name}</span>
          </nav>

          <Link
            to={`/packages${location.search}`}
            className="text-accent hover:underline font-semibold hidden sm:inline-flex items-center gap-1"
          >
            ← Back to search results
          </Link>
        </div>
      </div>

      {/* ── MAIN CONTENT CONTAINER (2 COLUMNS ON DESKTOP) ────────────────────── */}
      <main className="container-page py-6 sm:py-10 flex-1 w-full">
        
        {/* Title, Subtitle and Top Action */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[clamp(2rem,3.5vw,3rem)] font-bold text-text tracking-tight leading-[1.12]">
              {pkg.name}
            </h1>
            <p className="text-base text-text-2 mt-1.5 font-medium">
              {pkg.duration} · {destNames.join(' and ')} · Private cab + vetted stays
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
            
            {/* Top Inclusions Checklist */}
            <div className="p-6 rounded-card border border-line-soft bg-surface space-y-3">
              <h3 className="text-base font-bold text-text uppercase tracking-wider">
                Holiday Inclusions & Standards
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-text">
                {pkg.inclusions.map((inc, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="text-accent font-bold mt-0.5">✓</span>
                    <span className="leading-relaxed">{inc}</span>
                  </li>
                ))}
                <li className="flex items-start gap-2.5">
                  <span className="text-accent font-bold mt-0.5">✓</span>
                  <span className="leading-relaxed">All toll taxes, state road taxes & driver night allowances included</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-accent font-bold mt-0.5">✓</span>
                  <span className="leading-relaxed">Dedicated local trip coordinator support on the ground</span>
                </li>
              </ul>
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
              selectedHotels={selection.hotels}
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
              onChangePickup={c => setSelection(prev => ({ ...prev, pickup: c }))}
              dropCity={selection.drop}
              onChangeDrop={c => setSelection(prev => ({ ...prev, drop: c }))}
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
            travellersSummary={travellersSummaryText}
            travelDate={selection.search.date}
            pickupCity={selection.pickup}
            dropCity={selection.drop}
            vehicleName={activeVehicle}
            mealPlanName={activeMealPlan}
            hotelSummary={activeHotelSummary}
            breakdown={breakdown}
            selectedSummary={fullCustomSummary}
            onScrollToCustomise={scrollToCustomisation}
          />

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
