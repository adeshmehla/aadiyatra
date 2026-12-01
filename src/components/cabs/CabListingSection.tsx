import React, { useState } from 'react';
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
} from 'lucide-react';
import {
  CabBookingDraft,
  ServerCabEstimate,
  VehicleCategoryId,
} from '../../features/cabs/types';
import { CabRouteMap } from './CabRouteMap';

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
  { id: 'sedan', label: 'Sedan (4 Seats)' },
  { id: 'suv', label: 'SUV (6 Seats)' },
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
  const [onlyFittingGroup, setOnlyFittingGroup] = useState<boolean>(false);
  const [expandedBreakdownId, setExpandedBreakdownId] = useState<string | null>(null);

  const totalGuests = draft.adults + draft.children;

  const filteredCabs = estimates.filter(item => {
    if (carTypeFilter !== 'all' && item.vehicle.id !== carTypeFilter) return false;
    if (onlyFittingGroup && !item.fitsParty) return false;
    return true;
  });

  // Reference estimate for shared route map
  const mapSource = filteredCabs[0] || estimates[0] || null;

  return (
    <section id="available-cabs" className="section bg-surface border-y border-line-soft">
      <div className="container-page space-y-8">
        {/* Section Heading + Dynamic Journey Summary */}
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
              {draft.journeyType === 'round-trip' ? 'Round trip' : 'One-way'} ·{' '}
              {draft.travelDate || 'Select date'} · {totalGuests}{' '}
              {totalGuests === 1 ? 'Traveller' : 'Travellers'} · Fixed price includes driver, tolls & state tax.
            </p>
          </div>

          <button
            type="button"
            aria-pressed={onlyFittingGroup}
            onClick={() => setOnlyFittingGroup(!onlyFittingGroup)}
            className="chip self-start lg:self-auto"
          >
            Only fit {totalGuests} {totalGuests === 1 ? 'guest' : 'guests'}
          </button>
        </div>

        {/* Car Type Filter Chips */}
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {CAR_FILTER_OPTIONS.map(opt => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={carTypeFilter === opt.id}
              onClick={() => setCarTypeFilter(opt.id)}
              className="chip shrink-0"
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Validation Error or Loading State */}
        {validationError ? (
          <div className="rounded-card border border-notice-line bg-notice-bg p-6 flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-danger shrink-0 mt-0.5" />
            <div>
              <h3 className="text-lg font-semibold text-danger">Adjust trip details above to view fares</h3>
              <p className="text-sm text-text mt-1">{validationError}</p>
            </div>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map(n => (
              <div
                key={n}
                className="h-80 rounded-card border border-line-soft bg-white p-6 animate-pulse"
              />
            ))}
          </div>
        ) : filteredCabs.length === 0 ? (
          <div className="rounded-card border border-line bg-white p-8 text-center space-y-3">
            <h3 className="text-lg font-semibold text-text">No vehicle matches this filter</h3>
            <p className="text-sm text-text-2">
              Try resetting car filters or choosing a larger vehicle category for {totalGuests} guests.
            </p>
            <button
              type="button"
              onClick={() => {
                setCarTypeFilter('all');
                setOnlyFittingGroup(false);
              }}
              className="btn btn-secondary"
            >
              Reset vehicle filters
            </button>
          </div>
        ) : (
          /* ── CAB CARDS GRID ───────────────────────────────────────────────── */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredCabs.map(item => {
              const v = item.vehicle;
              const isSelected = draft.vehicleId === v.id;
              const isBreakdownOpen = expandedBreakdownId === v.id;

              return (
                <article
                  key={v.id}
                  className={`rounded-card border bg-white p-6 shadow-sh-1 flex flex-col justify-between gap-5 transition-all ${
                    isSelected ? 'border-accent ring-1 ring-accent' : 'border-line'
                  } ${!item.fitsParty ? 'opacity-85' : ''}`}
                >
                  <div className="space-y-5">
                    {/* Top: Route pill + Vehicle Title + Photo */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-pill bg-surface border border-line-soft text-xs font-semibold text-text">
                            {item.pickup} → {item.destination}
                          </span>
                          <span className="text-xs font-medium text-text-2">
                            {item.journeyType === 'round-trip'
                              ? `Round trip (${item.tripDays} days)`
                              : 'One-way drop'}
                          </span>
                        </div>

                        <h3 className="text-xl font-bold text-text">{v.categoryName}</h3>
                        <p className="text-xs text-text-2">{v.exampleClassNote}</p>
                      </div>

                      <div className="w-24 h-16 sm:w-28 sm:h-20 rounded-input overflow-hidden bg-surface shrink-0 border border-line-soft">
                        <img
                          src={v.image}
                          alt={v.categoryName}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    </div>

                    {/* Short Trip Specs Strip: KM | Car Type | AC | Seat */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-input bg-surface border border-line-soft">
                      <div className="flex items-start gap-2">
                        <Route className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                        <div>
                          <span className="text-xs text-text-2 block leading-tight">Distance</span>
                          <strong className="text-xs font-semibold text-text tabular-nums">
                            {item.estimatedDistanceKm
                              ? `~${item.estimatedDistanceKm.toLocaleString('en-IN')} km`
                              : 'Ops verified'}
                          </strong>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <Car className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                        <div>
                          <span className="text-xs text-text-2 block leading-tight">Car Type</span>
                          <strong className="text-xs font-semibold text-text">
                            {v.id === 'sedan'
                              ? 'Sedan'
                              : v.id === 'suv'
                              ? 'SUV'
                              : v.id === 'premium-suv'
                              ? 'Innova / SUV'
                              : 'Tempo 12'}
                          </strong>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <Snowflake className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                        <div>
                          <span className="text-xs text-text-2 block leading-tight">AC</span>
                          <strong className="text-xs font-semibold text-text">AC Included</strong>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <Users className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                        <div>
                          <span className="text-xs text-text-2 block leading-tight">Seats</span>
                          <strong className="text-xs font-semibold text-text">
                            Up to {v.passengerCapacity}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Luggage & AC transparency line */}
                    <div className="flex items-start gap-2 text-xs text-text-2">
                      <Briefcase className="w-4 h-4 text-text-3 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-text">{v.luggageCapacity}</strong> · {v.acInfo}
                      </span>
                    </div>

                    {/* What's Included List */}
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-text-2 uppercase tracking-wider block">
                        What’s included in your fare
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-text">
                        {[
                          '100% private cab (zero sharing)',
                          'Driver allowance & night stay',
                          'Highway tolls & state taxes',
                          '5% GST & agreed route stops',
                        ].map((inc, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                            <span>{inc}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Party Capacity Warning if exceeding seats */}
                    {!item.fitsParty && (
                      <div className="p-3 rounded-input bg-notice-bg border border-notice-line text-xs font-semibold text-danger">
                        Your group ({totalGuests} travellers) exceeds {v.passengerCapacity} passenger seats for this vehicle category.
                      </div>
                    )}

                    {/* Expandable Fare Breakdown */}
                    {item.pricing && (
                      <div className="border-t border-line-soft pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedBreakdownId(isBreakdownOpen ? null : v.id)
                          }
                          className="w-full min-h-[38px] flex items-center justify-between text-xs font-semibold text-text-2 hover:text-text cursor-pointer"
                        >
                          <span>View exact fare breakdown & exclusions</span>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${
                              isBreakdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {isBreakdownOpen && (
                          <div className="mt-2.5 p-3.5 rounded-input bg-surface border border-line-soft space-y-2 text-xs">
                            {item.pricing.breakdown.map((b, bi) => (
                              <div key={bi} className="flex justify-between gap-2">
                                <span className="text-text-2">{b.label}</span>
                                <span className="font-semibold text-text tabular-nums">
                                  ₹{b.amount.toLocaleString('en-IN')}
                                </span>
                              </div>
                            ))}
                            <div className="pt-2 border-t border-line text-text-2">
                              <strong className="text-text block mb-1">Not included:</strong>
                              <ul className="list-disc pl-4 space-y-0.5">
                                {item.pricing.excludedItems.slice(0, 2).map((ex, ei) => (
                                  <li key={ei}>{ex}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Card Footer: Total Price + CTA */}
                  <div className="pt-4 border-t border-line-soft flex flex-wrap items-center justify-between gap-4">
                    <div>
                      {item.requiresOpsQuote || !item.pricing ? (
                        <>
                          <span className="text-xs text-text-2 block">Custom corridor fare</span>
                          <strong className="text-lg font-bold text-text">
                            Ops Quote Before Confirm
                          </strong>
                        </>
                      ) : (
                        <>
                          <span className="text-xs text-text-2 block">
                            Total price · All-inclusive
                          </span>
                          <div className="flex items-baseline gap-2">
                            <strong className="text-2xl sm:text-3xl font-bold text-text tabular-nums">
                              ₹{item.pricing.totalFare.toLocaleString('en-IN')}
                            </strong>
                            <span className="text-xs font-medium text-accent">
                              No hidden fees
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!item.fitsParty}
                      onClick={() => onSelectAndBook(v.id)}
                      className="btn btn-primary shrink-0 disabled:opacity-45"
                    >
                      <span>Select & Book</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Proposed Route Map Preview */}
        {mapSource && !validationError && (
          <div className="pt-4">
            <CabRouteMap
              pickup={mapSource.pickup}
              destination={mapSource.destination}
              journeyType={mapSource.journeyType}
              estimatedDistanceKm={mapSource.estimatedDistanceKm}
              estimatedDurationText={mapSource.estimatedDurationText}
              agreedStops={mapSource.defaultStops}
              routeNote={mapSource.routeNote}
              coordinates={mapSource.coordinates}
              mode="estimate"
            />
          </div>
        )}
      </div>
    </section>
  );
};
