import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { PACKAGES, PackageItem, ComfortLevel, TripType, PackageType } from '../data/packages';
import { REGIONS, RegionId, checkSeasonalNotice } from '../data/destinations';
import { SITE_CONFIG } from '../config/site';
import { PackageCard } from '../components/PackageCard';
import { SearchPill } from '../components/SearchPill';
import { SearchSheet } from '../components/SearchSheet';
import { FilterModal, FilterState } from '../components/FilterModal';
import { Footer } from '../components/Footer';
import { trackWhatsAppClick } from '../utils/tracking';

type SortOption = 'recommended' | 'price-asc' | 'price-desc' | 'duration-asc' | 'duration-desc';

const CATEGORIES: { id: string; label: string; icon: React.ReactNode }[] = [
  {
    id: 'all',
    label: 'All holidays',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="m8 3 4 8 5-5 5 15H2L8 3z"/>
      </svg>
    ),
  },
  {
    id: 'family',
    label: 'Family',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    ),
  },
  {
    id: 'couple',
    label: 'Couple',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
      </svg>
    ),
  },
  {
    id: 'adventure',
    label: 'Adventure',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </svg>
    ),
  },
  {
    id: 'pilgrimage',
    label: 'Pilgrimage',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/>
        <path d="M2 12h20"/>
      </svg>
    ),
  },
];

export const PackagesPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Create searchParams derived directly from location.search so ANY URL change triggers instant re-render
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);

  // Scroll state for sticky header border
  const [isScrolled, setIsScrolled] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isSearchSheetOpen, setIsSearchSheetOpen] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  // Category scroll container
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // 1. Parse URL Search Parameters (Input Contract)
  const regionParam = (searchParams.get('region') as RegionId) || 'himachal';
  const destString = searchParams.get('dest') || '';
  const destParam = useMemo(() => destString.split(',').filter(Boolean), [destString]);
  const fromParam = searchParams.get('from') || 'delhi';
  const dateParam = searchParams.get('date') || '';
  const flexParam = searchParams.get('flex') === '1';
  const adultsParam = parseInt(searchParams.get('adults') || '2', 10);
  const childrenParam = parseInt(searchParams.get('children') || '0', 10);
  const roomsParam = parseInt(searchParams.get('rooms') || '1', 10);
  const durationParam = searchParams.get('duration') || 'flexible';

  // 2. Parse New Filter Parameters from URL
  const sortParam = (searchParams.get('sort') as SortOption) || 'recommended';
  const minPriceParam = searchParams.get('minPrice') ? parseInt(searchParams.get('minPrice')!, 10) : 8000;
  const maxPriceParam = searchParams.get('maxPrice') ? parseInt(searchParams.get('maxPrice')!, 10) : 50000;
  const hotelString = searchParams.get('hotel') || '';
  const hotelParam = useMemo(() => (hotelString ? (hotelString.split(',') as ComfortLevel[]) : []), [hotelString]);
  const tripString = searchParams.get('trip') || '';
  const tripParam = useMemo(() => (tripString ? (tripString.split(',') as TripType[]) : []), [tripString]);
  const pickupParam = searchParams.get('pickup') || 'all';
  const typeParam = (searchParams.get('type') as 'all' | PackageType) || 'all';

  // Filter state for modal
  const [modalFilters, setModalFilters] = useState<FilterState>({
    minPrice: minPriceParam,
    maxPrice: maxPriceParam,
    duration: durationParam,
    comfortLevels: hotelParam,
    tripTypes: tripParam,
    pickup: pickupParam,
    packageType: typeParam,
  });

  // Keep modal state in sync with URL
  useEffect(() => {
    setModalFilters({
      minPrice: minPriceParam,
      maxPrice: maxPriceParam,
      duration: durationParam,
      comfortLevels: hotelParam,
      tripTypes: tripParam,
      pickup: pickupParam,
      packageType: typeParam,
    });
  }, [minPriceParam, maxPriceParam, durationParam, hotelParam, tripParam, pickupParam, typeParam]);

  // Track scroll position for header shadow and floating mobile button
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Update category scroll arrows visibility
  const checkCategoryScroll = () => {
    if (categoryScrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = categoryScrollRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkCategoryScroll();
  }, []);

  const scrollCategories = (direction: 'left' | 'right') => {
    if (categoryScrollRef.current) {
      const offset = direction === 'left' ? -200 : 200;
      categoryScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
      setTimeout(checkCategoryScroll, 250);
    }
  };

  // Helper to update URL params cleanly and instantly trigger React Router update
  const updateUrlParams = useCallback((newParams: Record<string, string | null>) => {
    const next = new URLSearchParams(location.search);
    Object.entries(newParams).forEach(([key, val]) => {
      if (val === null || val === '' || val === 'all') {
        next.delete(key);
      } else {
        next.set(key, val);
      }
    });
    const qs = next.toString();
    navigate(qs ? `?${qs}` : location.pathname, { replace: true });
  }, [location.search, location.pathname, navigate]);

  // Category chip filter in quick bar (trip type)
  const activeCategory = tripParam.length === 1 ? tripParam[0] : 'all';
  const handleSelectCategory = (catId: string) => {
    if (catId === 'all') {
      updateUrlParams({ trip: null });
    } else {
      updateUrlParams({ trip: catId });
    }
  };

  // Count active filters for badge
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (minPriceParam > 8000 || maxPriceParam < 50000) count++;
    if (durationParam !== 'flexible' && durationParam !== 'all') count++;
    if (hotelParam.length > 0) count += hotelParam.length;
    if (tripParam.length > 0 && activeCategory === 'all') count += tripParam.length;
    if (pickupParam !== 'all') count++;
    if (typeParam !== 'all') count++;
    return count;
  }, [minPriceParam, maxPriceParam, durationParam, hotelParam, tripParam, activeCategory, pickupParam, typeParam]);

  // Seasonal notice check
  const seasonalNotice = !noticeDismissed ? checkSeasonalNotice(destParam, dateParam) : null;

  // Filter & Rank packages according to Ranking Rules (Section 4.G)
  const { exactMatches, partialMatches, allCount } = useMemo(() => {
    let list = [...PACKAGES];

    // Filter by Region if no specific destination is selected
    if (regionParam && destParam.length === 0) {
      list = list.filter(pkg => pkg.regions.includes(regionParam));
    }

    // Filter by Price
    list = list.filter(pkg => {
      const priceEntry = pkg.priceTable[fromParam] || pkg.priceTable['delhi'];
      const lowestPrice = Math.min(priceEntry.comfort, priceEntry.premium, priceEntry.luxury);
      return lowestPrice >= minPriceParam && lowestPrice <= maxPriceParam;
    });

    // Filter by Duration
    if (durationParam && durationParam !== 'flexible' && durationParam !== 'all') {
      list = list.filter(pkg => pkg.durationCategory === durationParam);
    }

    // Filter by Hotel Comfort
    if (hotelParam.length > 0) {
      list = list.filter(pkg => pkg.comfortLevels.some(c => hotelParam.includes(c)));
    }

    // Filter by Trip Type
    if (tripParam.length > 0) {
      list = list.filter(pkg => pkg.tripTypes.some(t => tripParam.includes(t)));
    }

    // Filter by Pickup
    if (pickupParam !== 'all') {
      list = list.filter(pkg => pkg.pickups.includes(pickupParam));
    }

    // Filter by Package Type
    if (typeParam !== 'all') {
      list = list.filter(pkg => pkg.packageTypes.includes(typeParam));
    }

    // Grouping by Destination Matches:
    // 1. Packages covering ALL selected destinations
    // 2. Packages covering some of them ("Also worth considering")
    const exact: PackageItem[] = [];
    const partial: PackageItem[] = [];

    if (destParam.length === 0) {
      exact.push(...list);
    } else {
      list.forEach(pkg => {
        const hasAll = destParam.every(d => pkg.destinations.includes(d));
        if (hasAll) {
          exact.push(pkg);
        } else {
          const hasSome = destParam.some(d => pkg.destinations.includes(d));
          if (hasSome) {
            partial.push(pkg);
          }
        }
      });
    }

    // Sort function
    const sortFn = (a: PackageItem, b: PackageItem) => {
      const priceA = (a.priceTable[fromParam] || a.priceTable['delhi']).comfort;
      const priceB = (b.priceTable[fromParam] || b.priceTable['delhi']).comfort;

      switch (sortParam) {
        case 'price-asc':
          return priceA - priceB;
        case 'price-desc':
          return priceB - priceA;
        case 'duration-asc':
          return a.nights - b.nights;
        case 'duration-desc':
          return b.nights - a.nights;
        case 'recommended':
        default:
          // Packages supporting chosen pickup first
          const aSupportsPickup = a.pickups.includes(fromParam) ? 1 : 0;
          const bSupportsPickup = b.pickups.includes(fromParam) ? 1 : 0;
          return bSupportsPickup - aSupportsPickup;
      }
    };

    exact.sort(sortFn);
    partial.sort(sortFn);

    return {
      exactMatches: exact,
      partialMatches: partial,
      allCount: exact.length + partial.length,
    };
  }, [location.search, regionParam, destParam, fromParam, minPriceParam, maxPriceParam, durationParam, hotelParam, tripParam, pickupParam, typeParam, sortParam]);

  // Dynamic Title Generation
  const allDestinationsList = REGIONS.flatMap(r => r.destinations);
  const destNames = destParam
    .map(id => allDestinationsList.find(d => d.id === id)?.name)
    .filter(Boolean);

  const titleDestPart = destNames.length > 0 ? destNames.join(' and ') : 'Himalayan';
  const pickupLabel = fromParam.charAt(0).toUpperCase() + fromParam.slice(1);
  const pageH1 = `${titleDestPart} holidays from ${pickupLabel}`;

  // SEO dynamic title & meta
  useEffect(() => {
    document.title = `${pageH1} | ${SITE_CONFIG.brandName}`;
  }, [pageH1]);

  const searchPillDest = destNames.length > 0 ? destNames.join(', ') : 'All Destinations';
  const searchPillDate = flexParam
    ? 'Flexible dates'
    : dateParam
    ? new Date(dateParam).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    : 'Anytime';
  const searchPillTravellers = `${adultsParam} adult${adultsParam > 1 ? 's' : ''}${
    childrenParam > 0 ? `, ${childrenParam} kid${childrenParam > 1 ? 's' : ''}` : ''
  }`;

  const handleApplyFilterModal = () => {
    updateUrlParams({
      minPrice: modalFilters.minPrice !== 8000 ? String(modalFilters.minPrice) : null,
      maxPrice: modalFilters.maxPrice !== 50000 ? String(modalFilters.maxPrice) : null,
      duration: modalFilters.duration !== 'flexible' && modalFilters.duration !== 'all' ? modalFilters.duration : null,
      hotel: modalFilters.comfortLevels.length > 0 ? modalFilters.comfortLevels.join(',') : null,
      trip: modalFilters.tripTypes.length > 0 ? modalFilters.tripTypes.join(',') : null,
      pickup: modalFilters.pickup !== 'all' ? modalFilters.pickup : null,
      type: modalFilters.packageType !== 'all' ? modalFilters.packageType : null,
    });
    setIsFilterModalOpen(false);
  };

  const handleClearFilters = () => {
    updateUrlParams({
      minPrice: null,
      maxPrice: null,
      duration: null,
      hotel: null,
      trip: null,
      pickup: null,
      type: null,
    });
    setIsFilterModalOpen(false);
  };

  // Search Context passed to cards for real-time per-party price math
  const cardSearchContext = {
    from: fromParam,
    comfort: hotelParam[0] || 'comfort',
    packageType: typeParam !== 'all' ? typeParam : 'cab-stay',
    adults: adultsParam,
    children: childrenParam,
    rooms: roomsParam,
  };

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col justify-between">
      
      {/* ── A. HEADER (Sticky 80px desktop / 64px mobile) ────────────────────────── */}
      <header
        className={`sticky top-0 z-40 bg-white transition-all duration-t ${
          isScrolled ? 'border-b border-line-soft shadow-sh-1' : 'border-b border-line-soft'
        }`}
      >
        <div className="container-page h-16 sm:h-20 flex items-center justify-between gap-2.5 sm:gap-4">
          
          {/* Left: Back to Home + Brand */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 min-h-[40px] h-[40px] sm:min-h-[44px] sm:h-[44px] rounded-btn border border-line hover:border-text text-sm font-bold text-text bg-surface/90 hover:bg-surface transition-all cursor-pointer shadow-xs shrink-0"
              aria-label="Back to Home"
              title="Return to Home"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span className="text-sm font-semibold">Home</span>
            </Link>

            <Link
              to="/"
              className="hidden md:flex items-center gap-2 text-text font-bold text-lg tracking-tight group focus-visible:ring-2 focus-visible:ring-text rounded-md shrink-0"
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

          {/* Centre: Compact Search Pill */}
          <div className="flex-1 flex justify-center max-w-lg min-w-0">
            <SearchPill
              destinationsText={searchPillDest}
              dateText={searchPillDate}
              travellersText={searchPillTravellers}
              onClick={() => setIsSearchSheetOpen(true)}
              className="w-full sm:w-auto"
            />
          </div>

          {/* Right: Cab Booking + WhatsApp Contact */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/cabs"
              className="hidden lg:inline-flex items-center px-3.5 min-h-[44px] rounded-btn border border-line hover:border-text text-sm font-semibold text-text bg-white transition-colors"
            >
              Cab Booking
            </Link>
            <a
              href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
                `Hi ${SITE_CONFIG.brandName}, I'm viewing packages for ${titleDestPart}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackWhatsAppClick('packages_header')}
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

      {/* ── B. NOTICE AREA (Only when relevant) ──────────────────────────────────── */}
      {seasonalNotice && (
        <div className="container-page mt-4 w-full">
          <div className="bg-notice-bg border border-notice-line rounded-[12px] p-3.5 sm:p-4 flex items-start justify-between gap-3 text-sm text-[#5B4710] shadow-sm animate-fade-in">
            <div className="flex items-start gap-2.5">
              <svg className="w-4 h-4 text-[#8C6D15] shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span className="leading-relaxed font-normal">
                {seasonalNotice}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setNoticeDismissed(true)}
              className="text-xs text-[#8C6D15] hover:text-[#5B4710] p-1 font-bold"
              aria-label="Dismiss seasonal notice"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ── D. QUICK-FILTER CHIP ROW (Airbnb Category Bar Style) ────────────────── */}
      <div className="border-b border-line-soft bg-white sticky top-16 sm:top-20 z-30">
        <div className="container-page relative">
          
          {/* Desktop Left Scroll Arrow */}
          {canScrollLeft && (
            <button
              onClick={() => scrollCategories('left')}
              className="hidden lg:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-line shadow-sh-1 items-center justify-center hover:scale-105"
              aria-label="Scroll left"
            >
              ‹
            </button>
          )}

          {/* Category Bar */}
          <div
            ref={categoryScrollRef}
            onScroll={checkCategoryScroll}
            className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar scroll-smooth py-2.5"
          >
            {CATEGORIES.map(cat => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-center gap-1.5 pb-2 pt-1 transition-all shrink-0 cursor-pointer relative ${
                    isSelected
                      ? 'text-text font-semibold'
                      : 'text-text-2 hover:text-text font-normal'
                  }`}
                >
                  <div className={`transition-transform duration-fast ${isSelected ? 'scale-110 text-accent' : 'text-text-2'}`}>
                    {cat.icon}
                  </div>
                  <span className="text-xs tracking-tight whitespace-nowrap">{cat.label}</span>
                  {isSelected && (
                    <span className="absolute bottom-0 inset-x-0 h-[2px] bg-text rounded-full" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Desktop Right Scroll Arrow */}
          {canScrollRight && (
            <button
              onClick={() => scrollCategories('right')}
              className="hidden lg:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-line shadow-sh-1 items-center justify-center hover:scale-105"
              aria-label="Scroll right"
            >
              ›
            </button>
          )}

        </div>
      </div>

      {/* ── C. TITLE ROW & FILTER CONTROLS ───────────────────────────────────────── */}
      <main className="container-page py-6 sm:py-10 flex-1 w-full">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-sm text-text-2">
          <Link to="/" className="hover:text-text flex items-center gap-1.5 transition-colors font-medium">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            Home
          </Link>
          <span className="text-line text-xs">/</span>
          <span className="text-text font-semibold">Packages</span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-text tracking-[-0.02em]">
              {pageH1}
            </h1>
            <p className="text-sm text-text-2 mt-1.5">
              {allCount} package{allCount !== 1 ? 's' : ''} · {adultsParam} adult{adultsParam > 1 ? 's' : ''}{' '}
              {durationParam !== 'flexible' && durationParam !== 'all' ? `· ${durationParam} days` : ''} · Prices are illustrative
            </p>
          </div>

          {/* Filters & Sort Controls */}
          <div className="flex items-center gap-3">
            {/* Sort Select */}
            <div className="relative">
              <select
                value={sortParam}
                onChange={e => updateUrlParams({ sort: e.target.value })}
                className="appearance-none pl-3.5 pr-8 min-h-[44px] h-[44px] rounded-btn border border-line text-sm font-semibold text-text bg-white hover:border-text cursor-pointer focus-visible:ring-2 focus-visible:ring-text"
                aria-label="Sort packages"
              >
                <option value="recommended">Recommended</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="duration-asc">Shortest duration</option>
                <option value="duration-desc">Longest duration</option>
              </select>
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-text-2 text-xs">
                ▼
              </span>
            </div>

            {/* Filters Button with Badge */}
            <button
              type="button"
              onClick={() => setIsFilterModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 min-h-[44px] h-[44px] rounded-btn border border-line text-sm font-semibold text-text bg-white hover:border-text transition-colors focus-visible:ring-2 focus-visible:ring-text shadow-sm cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" x2="20" y1="21" y2="21"/>
                <line x1="4" x2="20" y1="14" y2="14"/>
                <line x1="4" x2="20" y1="7" y2="7"/>
                <circle cx="14" cy="14" r="2"/>
                <circle cx="8" cy="7" r="2"/>
                <circle cx="16" cy="21" r="2"/>
              </svg>
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-accent text-white text-xs font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ── E. RESULTS GRID ──────────────────────────────────────────────────────── */}
        {allCount > 0 ? (
          <div className="space-y-12">
            
            {/* 1. Exact Match Grid */}
            {exactMatches.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
                {exactMatches.map((pkg, idx) => (
                  <PackageCard
                    key={pkg.slug}
                    packageItem={pkg}
                    searchContext={cardSearchContext}
                    priorityImage={idx === 0}
                  />
                ))}
              </div>
            )}

            {/* 2. Partial Matches Section: "Also worth considering" */}
            {partialMatches.length > 0 && (
              <div className="pt-8 border-t border-line-soft">
                <h2 className="text-xl font-semibold text-text mb-2">
                  Also worth considering
                </h2>
                <p className="text-sm text-text-2 mb-6">
                  Packages covering selected stops in adjacent Himalayan valleys
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
                  {partialMatches.map(pkg => (
                    <PackageCard
                      key={pkg.slug}
                      packageItem={pkg}
                      searchContext={cardSearchContext}
                    />
                  ))}
                </div>
              </div>
            )}

          </div>
        ) : (
          /* ── I. EMPTY STATE ─────────────────────────────────────────────────────── */
          <div className="py-20 text-center max-w-md mx-auto">
            <h3 className="text-lg font-semibold text-text mb-2">
              No packages match these filters
            </h3>
            <p className="text-sm text-text-2 mb-6 leading-relaxed">
              Try adjusting your price range, duration, or comfort category. Or let our team build a custom itinerary.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleClearFilters}
                className="w-full sm:w-auto px-6 min-h-[52px] h-[52px] rounded-btn border border-line text-base font-semibold hover:border-text transition-colors flex items-center justify-center"
              >
                Clear all filters
              </button>

              <a
                href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
                  `Hi ${SITE_CONFIG.brandName}, I was looking for a package for ${titleDestPart} (${fromParam} pickup, ${durationParam} days) but couldn't find matching filters. Can you assist?`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppClick('empty_results_wa')}
                className="w-full sm:w-auto px-6 min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-semibold hover:bg-accent-hover transition-colors flex items-center justify-center"
              >
                Talk to us on WhatsApp
              </a>
            </div>
          </div>
        )}

      </main>

      {/* ── J. MOBILE FLOATING "FILTERS" PILL BUTTON (While scrolling) ──────────── */}
      <div className="fixed bottom-6 inset-x-0 z-30 flex justify-center sm:hidden pointer-events-none safe-pb">
        <button
          type="button"
          onClick={() => setIsFilterModalOpen(true)}
          className="pointer-events-auto inline-flex items-center gap-2 px-5 min-h-[44px] h-[44px] rounded-pill bg-[#222222] text-white text-xs font-semibold shadow-sh-2 hover:scale-105 transition-transform"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="4" x2="20" y1="21" y2="21"/>
            <line x1="4" x2="20" y1="14" y2="14"/>
            <line x1="4" x2="20" y1="7" y2="7"/>
            <circle cx="14" cy="14" r="2"/>
            <circle cx="8" cy="7" r="2"/>
            <circle cx="16" cy="21" r="2"/>
          </svg>
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-accent text-white text-xs font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* ── FILTER MODAL ────────────────────────────────────────────────────────── */}
      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        filters={modalFilters}
        onChange={setModalFilters}
        onApply={handleApplyFilterModal}
        onClear={handleClearFilters}
        totalMatching={allCount}
        allPackages={PACKAGES}
      />

      {/* ── SEARCH SHEET FOR EDITING CORE QUERY ─────────────────────────────────── */}
      <SearchSheet
        isOpen={isSearchSheetOpen}
        onClose={() => setIsSearchSheetOpen(false)}
        initialValues={{
          region: regionParam,
          destinations: destParam,
          from: fromParam,
          date: dateParam,
          flex: flexParam,
          adults: adultsParam,
          children: childrenParam,
          rooms: roomsParam,
          duration: durationParam,
        }}
        onApplySearch={updated => {
          const next = new URLSearchParams(searchParams);
          next.set('region', updated.region);
          if (updated.destinations.length > 0) {
            next.set('dest', updated.destinations.join(','));
          } else {
            next.delete('dest');
          }
          next.set('from', updated.from);
          if (updated.date) {
            next.set('date', updated.date);
          } else {
            next.delete('date');
          }
          next.set('flex', updated.flex ? '1' : '0');
          next.set('adults', String(updated.adults));
          next.set('children', String(updated.children));
          next.set('rooms', String(updated.rooms));
          next.set('duration', updated.duration);
          const qs = next.toString();
          navigate(qs ? `?${qs}` : location.pathname, { replace: true });
        }}
      />

      {/* ── K. FOOTER ───────────────────────────────────────────────────────────── */}
      <Footer />

    </div>
  );
};

export default PackagesPage;
