import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, Info, ArrowRight } from 'lucide-react';
import { ServerCabEstimate } from '../../features/cabs/types';

interface CabFareEstimateCardProps {
  estimate: ServerCabEstimate | null;
  isEstimating: boolean;
  validationError: string | null;
  onContinueToBooking: () => void;
}

export const CabFareEstimateCard: React.FC<CabFareEstimateCardProps> = ({
  estimate,
  isEstimating,
  validationError,
  onContinueToBooking,
}) => {
  const [showBreakdown, setShowBreakdown] = useState(false);

  return (
    <div className="rounded-card border border-line bg-white p-6 shadow-sh-2 space-y-5">
      <div>
        <span className="text-xs font-semibold text-accent uppercase tracking-wider block">
          Server-Calculated Quotation
        </span>

        {isEstimating ? (
          <div className="py-6 space-y-2">
            <div className="h-9 w-40 rounded-input bg-surface animate-pulse" />
            <p className="text-sm text-text-2">Checking corridor rules and all-inclusive fare...</p>
          </div>
        ) : validationError || !estimate ? (
          <div className="py-4 space-y-2">
            <h3 className="text-xl font-semibold text-text">Enter valid journey details</h3>
            <p className="text-sm text-text-2">
              {validationError || 'Choose pickup, destination, advance travel dates, and vehicle category to calculate your transparent fare.'}
            </p>
          </div>
        ) : estimate.requiresOpsQuote || !estimate.pricing ? (
          <div className="pt-2 space-y-3">
            <h3 className="text-2xl font-bold text-text">Operations Quotation Required</h3>
            <div className="p-4 rounded-input bg-notice-bg border border-notice-line text-sm text-text space-y-1.5">
              <strong className="font-semibold block">Custom route outside standard rate card</strong>
              <p>
                We never guess or hide charges inside an invented price. Submit your request and our operations team will verify exact distance, supplier availability, and tolls before quoting.
              </p>
            </div>
          </div>
        ) : (
          <div className="pt-2 space-y-2">
            <p className="text-sm font-medium text-text-2">Your total journey price</p>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-4xl font-bold text-text tabular-nums tracking-tight">
                ₹{estimate.pricing.totalFare.toLocaleString('en-IN')}
              </span>
              <span className="text-sm font-medium text-accent">
                All-inclusive fare
              </span>
            </div>
            {estimate.isDemoTariff && (
              <p className="text-xs text-text-3">
                Standard corridor estimate (pending operations supplier verification before confirmation).
              </p>
            )}
          </div>
        )}
      </div>

      {estimate && !validationError && (
        <>
          {/* Included Core Promises */}
          <ul className="space-y-2.5 border-t border-line-soft pt-4 text-sm text-text">
            {[
              `Private ${estimate.vehicle.categoryName} (exclusively for ${estimate.totalPassengers} guests)`,
              'Driver allowance & overnight stay included',
              'Highway tolls and applicable state taxes included',
              'Confirmed route and agreed stops',
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-1" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="p-3.5 rounded-input bg-surface border border-line-soft text-xs text-text-2 flex items-start gap-2">
            <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <span>
              No hidden charges for the items included in your confirmed quotation.
            </span>
          </div>

          {/* Expandable Breakdown */}
          {estimate.pricing && (
            <div className="border-t border-line-soft pt-3">
              <button
                type="button"
                aria-expanded={showBreakdown}
                onClick={() => setShowBreakdown(!showBreakdown)}
                className="w-full min-h-[44px] flex items-center justify-between text-sm font-semibold text-text cursor-pointer"
              >
                <span>View itemized breakdown & exclusions</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${showBreakdown ? 'rotate-180' : ''}`}
                />
              </button>

              {showBreakdown && (
                <div className="mt-3 space-y-4 text-sm">
                  <div className="space-y-2 p-3.5 rounded-input bg-surface border border-line-soft">
                    {estimate.pricing.breakdown.map((row, idx) => (
                      <div key={idx} className="flex items-start justify-between gap-3">
                        <span className="text-text-2">{row.label}</span>
                        <span className="font-semibold text-text tabular-nums shrink-0">
                          ₹{row.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-line flex items-center justify-between font-bold text-text">
                      <span>Total all-inclusive fare</span>
                      <span className="tabular-nums">
                        ₹{estimate.pricing.totalFare.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-text-2">
                    <p className="font-semibold text-text">Excluded (never hidden):</p>
                    <ul className="list-disc pl-4 space-y-1">
                      {estimate.pricing.excludedItems.map((ex, i) => (
                        <li key={i}>{ex}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Primary Action */}
      <div className="pt-1 space-y-2.5">
        <button
          type="button"
          disabled={Boolean(validationError) || isEstimating || !estimate}
          onClick={onContinueToBooking}
          className="btn btn-primary w-full disabled:opacity-50"
        >
          <span>Continue to Booking</span>
          <ArrowRight className="w-4 h-4" />
        </button>
        <p className="text-xs text-center text-text-3">
          Submitting a request does not auto-confirm or charge your card. Operations verifies vehicle & route first.
        </p>
      </div>
    </div>
  );
};
