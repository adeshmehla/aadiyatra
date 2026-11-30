import React from 'react';
import { REGIONS, RegionId } from '../data/destinations';
import { IMAGE_SLOTS } from '../data/images';

interface LocationCardsProps {
  selectedDestinations: string[];
  activeRegion: RegionId;
  onRegionChange: (region: RegionId) => void;
  onToggleDestination: (destId: string, region: RegionId) => void;
  onClearSelection: () => void;
  onDone?: () => void;
  destinationError?: string | null;
  className?: string;
}

export const LocationCards: React.FC<LocationCardsProps> = ({
  selectedDestinations,
  activeRegion,
  onRegionChange,
  onToggleDestination,
  onClearSelection,
  onDone,
  destinationError,
  className = '',
}) => {
  const currentRegionData = REGIONS.find(r => r.id === activeRegion) || REGIONS[0];
  const allDestinations = REGIONS.flatMap(r => r.destinations);

  const selectedInThisRegion = currentRegionData.destinations.filter(d =>
    selectedDestinations.includes(d.id)
  );

  return (
    <div className={`flex flex-col text-left ${className}`}>
      {/* 1. Region Switcher Tabs */}
      <div className="flex items-center justify-between pb-3 border-b border-line-soft mb-3">
        <div className="flex gap-2 sm:gap-4">
          {REGIONS.map(reg => {
            const isCurrent = activeRegion === reg.id;
            return (
              <button
                key={reg.id}
                type="button"
                onClick={() => onRegionChange(reg.id)}
                className={`text-sm sm:text-base font-bold pb-2 relative transition-colors cursor-pointer ${
                  isCurrent ? 'text-accent' : 'text-text-2 hover:text-text'
                }`}
              >
                <span>{reg.name}</span>
                <span className="ml-1.5 text-xs text-text-3 font-normal">
                  ({reg.destinations.length})
                </span>
                {isCurrent && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 bg-accent rounded-full" />
                )}
              </button>
            );
          })}
        </div>
        <span className="text-xs text-text-3 hidden sm:inline">Multi-select in 1 region</span>
      </div>

      {/* Error Notice */}
      {destinationError && (
        <p className="text-xs text-danger font-medium mb-3 bg-red-50 p-2.5 rounded-lg border border-red-200">
          {destinationError}
        </p>
      )}

      {/* 2. ALWAYS-VISIBLE SELECTED LOCATIONS TRAY */}
      {selectedDestinations.length > 0 && (
        <div className="mb-3 p-2.5 sm:p-3 rounded-card bg-accent-soft border border-accent/20 flex flex-wrap items-center justify-between gap-2 animate-fade-in">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-accent uppercase tracking-wider mr-1">
              Selected ({selectedDestinations.length}):
            </span>
            {selectedDestinations.map(id => {
              const destObj = allDestinations.find(d => d.id === id);
              if (!destObj) return null;
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-accent text-white text-xs font-semibold shadow-sm"
                >
                  <span>{destObj.name}</span>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      onToggleDestination(destObj.id, destObj.region);
                    }}
                    className="hover:text-white/70 p-0.5 rounded-full"
                    aria-label={`Remove ${destObj.name}`}
                  >
                    ✕
                  </button>
                </span>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onClearSelection}
            className="text-xs text-accent hover:text-danger font-semibold underline shrink-0 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}

      {/* 3. BEAUTIFUL LOCATION CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 max-h-[380px] sm:max-h-[420px] overflow-y-auto pr-1 py-1 no-scrollbar">
        {currentRegionData.destinations.map(dest => {
          const isSelected = selectedDestinations.includes(dest.id);
          const imgMeta = dest.imageSlot ? IMAGE_SLOTS[dest.imageSlot] : undefined;

          return (
            <button
              key={dest.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggleDestination(dest.id, dest.region)}
              className={`w-full group cursor-pointer rounded-card p-3 border transition-all text-left flex items-start gap-3 relative select-none ${
                isSelected
                  ? 'border-accent bg-accent-soft ring-1 ring-accent shadow-sm'
                  : 'border-line-soft bg-white hover:border-line hover:bg-surface'
              }`}
            >
              {/* Thumbnail / Landscape Preview */}
              <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-surface border border-line-soft relative">
                {imgMeta ? (
                  <img
                    src={imgMeta.filePath}
                    alt={dest.name}
                    loading="lazy"
                    onError={e => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : null}
                <div
                  className={`absolute inset-0 -z-10 bg-gradient-to-br ${
                    imgMeta?.fallbackGradient || 'from-[#245C48]/30 to-[#122A22]/40'
                  } flex items-center justify-center`}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent/60">
                    <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
                  </svg>
                </div>
              </div>

              {/* Information */}
              <div className="flex-1 min-w-0 pr-6">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className={`text-base font-bold leading-snug ${isSelected ? 'text-accent' : 'text-text'}`}>
                    {dest.name}
                  </h4>
                  {dest.tag && (
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-pill shrink-0 ${
                        isSelected
                          ? 'bg-accent text-white'
                          : 'bg-surface text-text-2 border border-line-soft'
                      }`}
                    >
                      {dest.tag}
                    </span>
                  )}
                </div>
                <p className="text-xs text-text-2 mt-1 line-clamp-2 leading-relaxed">
                  {dest.tagline || 'Scenic mountain valley with trusted stays'}
                </p>
              </div>

              {/* Circular Selection Checkmark (Top-Right) */}
              <div
                className={`absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                  isSelected
                    ? 'bg-accent border-accent text-white scale-105 shadow-sm'
                    : 'border-line bg-white text-transparent group-hover:border-text-3'
                }`}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
            </button>
          );
        })}
      </div>

      {/* 4. Popover Footer with Clear and Done */}
      <div className="mt-4 pt-3 border-t border-line-soft flex items-center justify-between">
        <p className="text-xs text-text-2">
          {selectedInThisRegion.length > 0 ? (
            <span>
              <strong className="text-text">{selectedInThisRegion.length}</strong> location
              {selectedInThisRegion.length > 1 ? 's' : ''} selected
            </span>
          ) : (
            <span>Select one or more destinations</span>
          )}
        </p>

        <div className="flex items-center gap-2">
          {selectedDestinations.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="text-xs text-text-2 hover:text-text underline px-2 py-1 cursor-pointer"
            >
              Reset
            </button>
          )}

          {onDone && (
            <button
              type="button"
              onClick={onDone}
              className="min-h-[44px] px-6 rounded-btn bg-accent text-white text-xs font-semibold hover:bg-accent-hover shadow-sm cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
