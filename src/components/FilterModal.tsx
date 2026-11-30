import React, { useEffect, useRef } from 'react';
import { PackageItem, ComfortLevel, TripType, PackageType } from '../data/packages';

export interface FilterState {
  minPrice: number;
  maxPrice: number;
  duration: string; // 'all' | '3-5' | '6-8' | '9-12' | 'flexible'
  comfortLevels: ComfortLevel[];
  tripTypes: TripType[];
  pickup: string; // 'all' | 'delhi' | 'chandigarh' | 'haridwar' | 'other'
  packageType: 'all' | PackageType;
}

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  onApply: () => void;
  onClear: () => void;
  totalMatching: number;
  allPackages: PackageItem[];
}

export const FilterModal: React.FC<FilterModalProps> = ({
  isOpen,
  onClose,
  filters,
  onChange,
  onApply,
  onClear,
  totalMatching,
  allPackages,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  // Keyboard accessibility: Escape closes modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Compute price bounds and histogram bars
  const priceList = allPackages.flatMap(p => Object.values(p.priceTable).flatMap(t => [t.comfort, t.premium, t.luxury]));
  const minAvailable = Math.min(...priceList, 8000);
  const maxAvailable = Math.max(...priceList, 45000);

  // SVG Histogram generation
  const barCount = 20;
  const bucketSize = (maxAvailable - minAvailable) / barCount;
  const buckets = Array(barCount).fill(0);
  priceList.forEach(price => {
    const idx = Math.min(barCount - 1, Math.floor((price - minAvailable) / bucketSize));
    buckets[idx]++;
  });
  const maxBucket = Math.max(...buckets, 1);

  const toggleComfort = (comfort: ComfortLevel) => {
    const current = [...filters.comfortLevels];
    const exists = current.includes(comfort);
    const updated = exists ? current.filter(c => c !== comfort) : [...current, comfort];
    onChange({ ...filters, comfortLevels: updated });
  };

  const toggleTripType = (trip: TripType) => {
    const current = [...filters.tripTypes];
    const exists = current.includes(trip);
    const updated = exists ? current.filter(t => t !== trip) : [...current, trip];
    onChange({ ...filters, tripTypes: updated });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-text/50 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="filters-modal-title"
    >
      <div
        ref={modalRef}
        className="w-full sm:max-w-2xl bg-white sm:rounded-modal h-full sm:h-auto sm:max-h-[85vh] flex flex-col shadow-sh-2 overflow-hidden animate-slide-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line-soft shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="p-2 -ml-2 rounded-full text-text hover:bg-surface focus-visible:ring-2 focus-visible:ring-text"
            aria-label="Close filters"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <h2 id="filters-modal-title" className="text-base font-semibold text-text">
            Filters
          </h2>

          <div className="w-8" />
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-8 divide-y divide-line-soft">
          
          {/* 1. Price Range Section */}
          <div className="pt-0">
            <h3 className="text-base font-semibold text-text mb-1">Price range</h3>
            <p className="text-sm text-text-2 mb-4">Trip price per person based on 2 sharing</p>

            {/* SVG Histogram */}
            <div className="h-16 flex items-end gap-1 px-2 mb-3">
              {buckets.map((count, i) => {
                const heightPercent = (count / maxBucket) * 100;
                const barMinPrice = minAvailable + i * bucketSize;
                const isInRange = barMinPrice >= filters.minPrice && barMinPrice <= filters.maxPrice;
                return (
                  <div
                    key={i}
                    style={{ height: `${Math.max(10, heightPercent)}%` }}
                    className={`flex-1 rounded-t-sm transition-colors ${
                      isInRange ? 'bg-accent' : 'bg-line-soft'
                    }`}
                  />
                );
              })}
            </div>

            {/* Inputs */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-text-2 font-medium mb-1">Minimum</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base text-text-2">₹</span>
                  <input
                    type="number"
                    value={filters.minPrice}
                    onChange={e => onChange({ ...filters, minPrice: Number(e.target.value) })}
                    className="w-full pl-8 pr-3 py-2.5 rounded-input border border-line text-base text-text bg-white tabular-nums focus-visible:ring-2 focus-visible:ring-text"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-text-2 font-medium mb-1">Maximum</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base text-text-2">₹</span>
                  <input
                    type="number"
                    value={filters.maxPrice}
                    onChange={e => onChange({ ...filters, maxPrice: Number(e.target.value) })}
                    className="w-full pl-8 pr-3 py-2.5 rounded-input border border-line text-base text-text bg-white tabular-nums focus-visible:ring-2 focus-visible:ring-text"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Duration */}
          <div className="pt-8">
            <h3 className="text-base font-semibold text-text mb-3">Trip duration</h3>
            <div className="flex flex-wrap gap-2.5">
              {[
                { id: 'all', label: 'All durations' },
                { id: '3-5', label: '3 to 5 days' },
                { id: '6-8', label: '6 to 8 days' },
                { id: '9-12', label: '9 to 12 days' },
                { id: 'flexible', label: 'Flexible' },
              ].map(dur => (
                <button
                  key={dur.id}
                  type="button"
                  onClick={() => onChange({ ...filters, duration: dur.id })}
                  className={`min-h-[44px] px-4 py-2 rounded-pill text-sm font-medium transition-colors inline-flex items-center ${
                    filters.duration === dur.id
                      ? 'bg-accent text-white font-semibold'
                      : 'bg-surface text-text hover:bg-line-soft'
                  }`}
                >
                  {dur.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Hotel Comfort */}
          <div className="pt-8">
            <h3 className="text-base font-semibold text-text mb-1">Hotel comfort category</h3>
            <p className="text-sm text-text-2 mb-3">Verified mountain stays with clean private rooms and views</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'comfort' as ComfortLevel, label: 'Comfort', desc: 'Clean 3-star style boutique stays' },
                { id: 'premium' as ComfortLevel, label: 'Premium', desc: 'Top 4-star style valley view resorts' },
                { id: 'luxury' as ComfortLevel, label: 'Luxury', desc: '5-star style heritage villas & spas' },
              ].map(cat => {
                const isSelected = filters.comfortLevels.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleComfort(cat.id)}
                    className={`p-3.5 rounded-card border text-left transition-all ${
                      isSelected
                        ? 'border-accent bg-accent-soft'
                        : 'border-line-soft hover:border-line'
                    }`}
                  >
                    <p className={`text-base font-semibold ${isSelected ? 'text-accent' : 'text-text'}`}>
                      {cat.label}
                    </p>
                    <p className="text-xs text-text-2 mt-0.5 leading-snug">{cat.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Trip Type */}
          <div className="pt-8">
            <h3 className="text-base font-semibold text-text mb-3">Trip type & purpose</h3>
            <div className="flex flex-wrap gap-2.5">
              {[
                { id: 'family' as TripType, label: 'Family' },
                { id: 'couple' as TripType, label: 'Couple' },
                { id: 'group' as TripType, label: 'Group' },
                { id: 'adventure' as TripType, label: 'Adventure' },
                { id: 'pilgrimage' as TripType, label: 'Pilgrimage' },
              ].map(t => {
                const isSelected = filters.tripTypes.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTripType(t.id)}
                    className={`min-h-[44px] px-4 py-2 rounded-pill text-sm font-medium transition-colors inline-flex items-center ${
                      isSelected
                        ? 'bg-accent text-white font-semibold'
                        : 'bg-surface text-text hover:bg-line-soft'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Pickup Location */}
          <div className="pt-8">
            <h3 className="text-base font-semibold text-text mb-3">Pickup city</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'all', label: 'All pickups' },
                { id: 'delhi', label: 'Delhi' },
                { id: 'chandigarh', label: 'Chandigarh' },
                { id: 'haridwar', label: 'Haridwar' },
              ].map(city => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => onChange({ ...filters, pickup: city.id })}
                  className={`min-h-[44px] py-2 px-3 rounded-btn text-sm font-medium text-center transition-colors flex items-center justify-center ${
                    filters.pickup === city.id
                      ? 'bg-accent text-white font-semibold'
                      : 'bg-surface text-text hover:bg-line-soft'
                  }`}
                >
                  {city.label}
                </button>
              ))}
            </div>
          </div>

          {/* 6. Package Type */}
          <div className="pt-8">
            <h3 className="text-base font-semibold text-text mb-3">What's included?</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'all' as const, label: 'All packages' },
                { id: 'cab-stay' as const, label: 'Cab + Hotel stays' },
                { id: 'cab-only' as const, label: 'Private cab only' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...filters, packageType: opt.id })}
                  className={`p-3 min-h-[48px] rounded-card border text-sm font-medium text-center transition-all flex items-center justify-center ${
                    filters.packageType === opt.id
                      ? 'border-accent bg-accent-soft text-accent font-semibold'
                      : 'border-line-soft hover:border-line text-text'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Sticky Footer */}
        <div className="p-4 sm:px-8 border-t border-line-soft bg-white flex items-center justify-between shrink-0 safe-pb">
          <button
            type="button"
            onClick={onClear}
            className="text-base font-semibold text-text underline hover:text-accent focus-visible:ring-2 focus-visible:ring-text"
          >
            Clear all
          </button>

          <button
            type="button"
            onClick={onApply}
            aria-live="polite"
            className="px-6 min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-semibold hover:bg-accent-hover transition-colors shadow-sh-1 flex items-center justify-center"
          >
            Show {totalMatching} package{totalMatching !== 1 ? 's' : ''}
          </button>
        </div>
      </div>
    </div>
  );
};
