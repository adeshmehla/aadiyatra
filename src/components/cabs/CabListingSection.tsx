import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  Route,
  Car,
  Snowflake,
  Users,
  Briefcase,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  CabBookingDraft,
  ServerCabEstimate,
  VehicleCategoryId,
} from '../../features/cabs/types';
import { CabRouteMap } from './CabRouteMap';
import { AutoVehicleSlider } from './AutoVehicleSlider';
import { CustomSelect } from '../ui/CustomSelect';

export interface MultiCabEstimateItem extends ServerCabEstimate {
  fitsParty: boolean;
}

interface CabListingSectionProps {
  draft: CabBookingDraft;
  estimates: MultiCabEstimateItem[];
  isLoading: boolean;
  validationError: string | null;
  onSelectAndBook: (vehicleId: VehicleCategoryId) => void;
}

const CAR_FILTER_OPTIONS: { id: 'all' | VehicleCategoryId; label: string }[] = [
  { id: 'all', label: 'All car types' },
  { id: 'hatchback', label: 'Hatchback (4 Seats)' },
  { id: 'sedan', label: 'Sedan (4 Seats)' },
  { id: 'suv', label: 'MUV / SUV (6 Seats)' },
  { id: 'premium-suv', label: 'Premium SUV (Innova)' },
  { id: 'tempo', label: 'Tempo Traveller (12 Seats)' },
];

export const CabListingSection: React.FC<CabListingSectionProps> = ({
  draft,
  estimates,
  isLoading,
  validationError,
  onSelectAndBook,
}) => {
  const [carTypeFilter, setCarTypeFilter] = useState<'all' | VehicleCategoryId>('all');
  const [onlyFittingGroup, setOnlyFittingGroup] = useState<boolean>(true);
  const [sortBy, setSortBy] = useState<'recommended' | 'price-asc'>('recommended');
  const [expandedBreakdownId, setExpandedBreakdownId] = useState<string | null>(null);

  const totalGuests = draft.adults + draft.children;

  // Auto-reset car filter if party size grows beyond currently selected car filter
  useEffect(() => {
    if (carTypeFilter === 'all' || !onlyFittingGroup) return;
    const match = estimates.find(e => e.vehicle.id === carTypeFilter);
    if (match && !match.fitsParty) {
      setCarTypeFilter('all');
    }
  }, [totalGuests, estimates, carTypeFilter, onlyFittingGroup]);

  const getRecommendedVehicleId = (): VehicleCategoryId => {
    const needsHighClearance = estimates.some(e => e.requiresHighClearance);
    if (totalGuests >= 7) return 'tempo';
    if (totalGuests >= 5 || needsHighClearance) return 'suv';
    return 'sedan';
  };

  const recommendedId = getRecommendedVehicleId();
  const fittingCount = estimates.filter(e => e.fitsParty).length;

  const filteredCabs = estimates
    .filter(item => {
      if (carTypeFilter !== 'all' && item.vehicle.id !== carTypeFilter) return false;
      if (onlyFittingGroup && !item.fitsParty) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') {
        const pa = a.pricing?.totalFare ?? Number.MAX_SAFE_INTEGER;
        const pb = b.pricing?.totalFare ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      }
      if (a.vehicle.id === recommendedId && b.vehicle.id !== recommendedId) return -1;
      if (b.vehicle.id === recommendedId && a.vehicle.id !== recommendedId) return 1;
      if (a.fitsParty !== b.fitsParty) return a.fitsParty ? -1 : 1;
      return 0;
    });

  const referenceItem = filteredCabs[0] || estimates[0] || null;
  const seasonalAdvisory = referenceItem?.seasonalAdvisory || null;

  return (
    <section id="available-cabs" className="section bg-surface border-y border-line-soft">
      <div className="container-page space-y-6">
        {/* Section Heading + Dynamic Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-xs font-bold text-accent uppercase tracking-wider block mb-1.5">
              Compare All-Inclusive Private Vehicles
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-text">
              {draft.pickup && draft.destination
                ? `Private cabs for ${draft.pickup} → ${draft.destination}`
                : 'Choose your private cab'}
            </h2>
            <p className="mt-2 text-secondary">
              {draft.journeyType === 'round-trip'
                ? `Round trip (${referenceItem?.tripDays || 2} days)`
                : 'One-way drop'}{' '}
              · {draft.travelDate || 'Select date'} · {totalGuests}{' '}
              {totalGuests === 1 ? 'Traveller' : 'Travellers'} · Tolls, state green tax & driver bhatta included.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            <button
              type="button"
              aria-pressed={onlyFittingGroup}
              onClick={() => setOnlyFittingGroup(!onlyFittingGroup)}
              className="chip"
            >
              Fits {totalGuests} {totalGuests === 1 ? 'guest' : 'guests'} ({fittingCount}/{estimates.length || 5})
            </button>

            <CustomSelect
              ariaLabel="Sort cabs"
              value={sortBy}
              onChange={val => setSortBy(val as 'recommended' | 'price-asc')}
              variant="pill"
              menuAlign="right"
              className="min-w-[170px]"
              options={[
                { value: 'recommended', label: 'Sort: Best match' },
                { value: 'price-asc', label: 'Sort: Lowest fare' },
              ]}
            />
          </div>
        </div>

        {/* Car Type Filter Chips */}
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {CAR_FILTER_OPTIONS.map(opt => {
            const estMatch = estimates.find(e => e.vehicle.id === opt.id);
            const isDisabledByGroup =
              onlyFittingGroup && opt.id !== 'all' && estMatch && !estMatch.fitsParty;

            return (
              <button
                key={opt.id}
                type="button"
                disabled={Boolean(isDisabledByGroup)}
                aria-pressed={carTypeFilter === opt.id}
                onClick={() => setCarTypeFilter(opt.id)}
                className="chip shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Seasonal Winter Road Advisory */}
        {seasonalAdvisory && !validationError && (
          <div className="rounded-card border border-notice-line bg-notice-bg p-4 sm:p-5 flex items-start gap-3 text-sm text-text">
            <AlertTriangle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold block">Seasonal Road Advisory</strong>
              <p className="mt-0.5">{seasonalAdvisory}</p>
            </div>
          </div>
        )}

        {/* Validation Error / Loading / Empty / Sleek Horizontal Fleet List */}
        {validationError ? (
          <div className="rounded-card border border-notice-line bg-notice-bg p-6 flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-danger shrink-0 mt-0.5" />
            <div>
              <h3 className="text-lg font-semibold text-danger">Adjust trip details above to view fares</h3>
              <p className="text-sm text-text mt-1">{validationError}</p>
            </div>
          </div>
        ) : isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(n => (
              <div
                key={n}
                className="h-48 rounded-card border border-line-soft bg-white p-6 animate-pulse"
              />
            ))}
          </div>
        ) : filteredCabs.length === 0 ? (
          <div className="rounded-card border border-line bg-white p-8 text-center space-y-3">
            <h3 className="text-lg font-semibold text-text">No vehicle matches this filter</h3>
            <p className="text-sm text-text-2">
              Reset vehicle filters to inspect all available categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setCarTypeFilter('all');
                setOnlyFittingGroup(false);
              }}
              className="btn btn-secondary"
            >
              Show all vehicles
            </button>
          </div>
        ) : (
          /* ── COMPACT SLEEK UBER / MAKEMYTRIP STYLE HORIZONTAL CAB CARDS ────── */
          <div className="space-y-4">
            {filteredCabs.map(item => {
              const v = item.vehicle;
              const isSelected = draft.vehicleId === v.id;
              const isRecommended = item.fitsParty && v.id === recommendedId;
              const terrainMismatch = item.requiresHighClearance && v.highAltitudeReady === false;
              const isBreakdownOpen = expandedBreakdownId === v.id;

              const carTypeShort =
                v.id === 'hatchback'
                  ? 'Hatchback'
                  : v.id === 'sedan'
                  ? 'Sedan'
                  : v.id === 'suv'
                  ? 'MUV / SUV'
                  : v.id === 'premium-suv'
                  ? 'Innova / SUV'
                  : 'Tempo 12';

              return (
                <article
                  key={v.id}
                  className={`rounded-card border bg-white p-4 sm:p-5 shadow-sh-1 transition-all ${
                    isSelected ? 'border-accent ring-1 ring-accent' : 'border-line hover:border-text-3'
                  } ${!item.fitsParty ? 'opacity-85' : ''}`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-[230px_1fr_220px] gap-5 items-center">
                    {/* Left Zone: Full-car Studio Auto Slider */}
                    <AutoVehicleSlider
                      slides={v.slides || [{ src: v.image, modelLabel: v.categoryName }]}
                      altPrefix={v.categoryName}
                      className="w-full h-44 sm:h-48 lg:h-[164px]"
                    />

                    {/* Middle Zone: Trip Summary, Quick Specs & Inclusions */}
                    <div className="space-y-3 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-pill bg-surface border border-line-soft text-xs font-semibold text-text">
                          {item.pickup} → {item.destination}
                        </span>
                        {isRecommended && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-pill bg-accent-soft text-accent text-xs font-semibold">
                            Best fit for {totalGuests} {totalGuests === 1 ? 'guest' : 'guests'}
                          </span>
                        )}
                        {terrainMismatch && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-pill bg-notice-bg border border-notice-line text-danger text-xs font-semibold">
                            SUV recommended for passes
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-lg sm:text-xl font-bold text-text">{v.categoryName}</h3>
                        <p className="text-xs text-text-2">{v.exampleClassNote}</p>
                      </div>

                      {/* Scannable Specs Strip: KM | Car Type | AC | Seat | Bags */}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-text">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-input bg-surface border border-line-soft font-medium">
                          <Route className="w-3.5 h-3.5 text-accent" />
                          {item.kmPolicy?.includedKm
                            ? `${item.kmPolicy.includedKm.toLocaleString('en-IN')} km incl.`
                            : 'Ops quote'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-input bg-surface border border-line-soft font-medium">
                          <Car className="w-3.5 h-3.5 text-accent" />
                          {carTypeShort}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-input bg-surface border border-line-soft font-medium">
                          <Snowflake className="w-3.5 h-3.5 text-accent" />
                          AC Included
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-input bg-surface border border-line-soft font-medium">
                          <Users className="w-3.5 h-3.5 text-accent" />
                          Up to {v.passengerCapacity} seats
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-input bg-surface border border-line-soft font-medium">
                          <Briefcase className="w-3.5 h-3.5 text-accent" />
                          {v.luggageCapacity.split('+')[0].trim()}
                        </span>
                      </div>

                      {/* Inclusions + Extra-KM concise row */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-2">
                        <span className="inline-flex items-center gap-1 text-text font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                          Private vehicle, tolls, driver &amp; GST included
                        </span>
                        {item.kmPolicy && (
                          <span className="font-semibold text-accent">
                            After limit: ₹{item.kmPolicy.extraKmRate}/km
                          </span>
                        )}
                        {item.pricing && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedBreakdownId(isBreakdownOpen ? null : v.id)
                            }
                            className="inline-flex items-center gap-1 font-semibold text-text underline hover:text-accent cursor-pointer"
                          >
                            <span>{isBreakdownOpen ? 'Hide breakup' : 'Fare breakup & rules'}</span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                isBreakdownOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        )}
                      </div>

                      {!item.fitsParty && (
                        <p className="text-xs font-semibold text-danger">
                          Party ({totalGuests} guests) exceeds {v.passengerCapacity} passenger seats for this cab.
                        </p>
                      )}
                    </div>

                    {/* Right Zone: Price & CTA */}
                    <div className="pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-line-soft lg:pl-5 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3">
                      <div className="lg:text-right">
                        {item.requiresOpsQuote || !item.pricing ? (
                          <>
                            <span className="text-xs text-text-2 block">Custom corridor</span>
                            <strong className="text-base font-bold text-text">
                              Ops Quote Needed
                            </strong>
                          </>
                        ) : (
                          <>
                            <span className="text-xs text-text-2 block">All-inclusive total</span>
                            <strong className="text-2xl sm:text-3xl font-bold text-text tabular-nums block leading-tight">
                              ₹{item.pricing.totalFare.toLocaleString('en-IN')}
                            </strong>
                            <span className="text-xs font-medium text-accent">
                              No hidden charges
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!item.fitsParty}
                        onClick={() => onSelectAndBook(v.id)}
                        className="btn btn-primary lg:w-full px-5 shrink-0 disabled:opacity-45"
                      >
                        <span>Select &amp; Book</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Expandable Breakdown Drawer */}
                  {isBreakdownOpen && item.pricing && (
                    <div className="mt-4 pt-4 border-t border-line-soft grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-3.5 rounded-input bg-surface border border-line-soft space-y-1.5">
                        <strong className="text-text block mb-1">All-Inclusive Price Breakup</strong>
                        {item.pricing.breakdown.map((b, bi) => (
                          <div key={bi} className="flex justify-between gap-2">
                            <span className="text-text-2">{b.label}</span>
                            <span className="font-semibold text-text tabular-nums">
                              ₹{b.amount.toLocaleString('en-IN')}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="p-3.5 rounded-input bg-surface border border-line-soft space-y-1.5 text-text-2">
                        {item.kmPolicy && (
                          <p className="text-text">
                            <strong>KM Rule:</strong> {item.kmPolicy.summary}
                          </p>
                        )}
                        <p className="text-text-2">
                          <strong>Hill AC Note:</strong> {v.acInfo}
                        </p>
                        <p className="text-text-2">
                          <strong>Excluded:</strong> Extra detours outside route, private Mall Road parking, personal meals/Rohtang permits.
                        </p>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Competitor Pricing Comparison Note + Proposed Route Map */}
        {referenceItem && !validationError && (
          <div className="space-y-6 pt-2">
            <div className="rounded-card border border-line bg-white p-5 sm:p-6 text-sm text-text-2 space-y-2">
              <strong className="text-text font-semibold block">
                Why AadiYatra all-inclusive pricing avoids surprise highway charges
              </strong>
              <p className="leading-relaxed">
                Standard aggregators (such as MakeMyTrip, Savaari, or Gozo base quotes) typically advertise base rental only—charging an extra ₹950–₹1,400 for highway tolls &amp; Himachal/Uttarakhand green taxes plus ₹400–₹700/day driver allowance at checkpoints. AadiYatra bundles those mandatory charges upfront with transparent extra-KM rates (<strong>₹10/km Hatchback · ₹12/km Sedan · ₹15/km MUV/SUV · ₹19/km Innova · ₹28/km Tempo</strong>) and standard <strong>250 km/day</strong> round-trip limits.
              </p>
            </div>

            <CabRouteMap
              pickup={referenceItem.pickup}
              destination={referenceItem.destination}
              journeyType={referenceItem.journeyType}
              estimatedDistanceKm={referenceItem.estimatedDistanceKm}
              estimatedDurationText={referenceItem.estimatedDurationText}
              agreedStops={referenceItem.defaultStops}
              routeNote={referenceItem.routeNote}
              coordinates={referenceItem.coordinates}
              mode="estimate"
            />
          </div>
        )}
      </div>
    </section>
  );
};
