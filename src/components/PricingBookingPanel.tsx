import React, { useState } from 'react';
import { SITE_CONFIG } from '../config/site';
import { InquiryModal } from './InquiryModal';

export interface PriceBreakdownItem {
  label: string;
  amount: number;
  note?: string;
}

interface PricingBookingPanelProps {
  packageName: string;
  durationText: string;
  perPersonPrice: number;
  partyTotalPrice: number;
  manualQuoteNotice?: string | null;
  travellersSummary: string;
  travelDate: string;
  pickupCity: string;
  dropCity: string;
  vehicleName: string;
  mealPlanName: string;
  hotelSummary: string;
  breakdown: PriceBreakdownItem[];
  selectedSummary: string;
  onScrollToCustomise: () => void;
}

export const PricingBookingPanel: React.FC<PricingBookingPanelProps> = ({
  packageName,
  durationText,
  perPersonPrice,
  partyTotalPrice,
  manualQuoteNotice,
  travellersSummary,
  travelDate,
  pickupCity,
  dropCity,
  vehicleName,
  mealPlanName,
  hotelSummary,
  breakdown,
  selectedSummary,
  onScrollToCustomise: _onScrollToCustomise,
}) => {
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);

  const whatsappMessage = `Hi ${SITE_CONFIG.brandName}, I am reviewing the "${packageName}" (${durationText}).\n\n• Pickup/Drop: ${pickupCity} to ${dropCity}\n• Travel Date: ${travelDate || 'Flexible'}\n• Party: ${travellersSummary}\n• ${manualQuoteNotice ? `Pricing Status: ${manualQuoteNotice}` : `Estimated Total: ₹${perPersonPrice.toLocaleString('en-IN')} / person (₹${partyTotalPrice.toLocaleString('en-IN')} total)`}\n• Customisations: ${selectedSummary}\n\nPlease verify live room availability and share next steps.`;

  return (
    <>
      {/* ── DESKTOP STICKY SIDEBAR (>= 1024px) ───────────────────────────────── */}
      <aside className="hidden lg:block w-[380px] xl:w-[410px] shrink-0">
        <div className="sticky top-24 rounded-card border border-line-soft bg-white p-6 shadow-sh-2 space-y-5">
          
          {/* Price Header */}
          <div className="space-y-1">
            <span className="text-xs font-bold text-text-2 uppercase tracking-wider block">
              Transparent Holiday Pricing
            </span>
            {manualQuoteNotice ? (
              <div className="p-3 rounded-input bg-notice-bg border border-notice-line text-sm text-[#5B4710] space-y-1">
                <strong className="font-bold text-base block">Custom Quote Required</strong>
                <p className="text-xs leading-relaxed">{manualQuoteNotice}</p>
              </div>
            ) : (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-text tabular-nums tracking-tight">
                    ₹{perPersonPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-sm font-normal text-text-2">
                    / person
                  </span>
                </div>
                <p className="text-sm text-text-2 font-medium">
                  Party Total: <strong className="text-text tabular-nums">₹{partyTotalPrice.toLocaleString('en-IN')}</strong> for {travellersSummary}
                </p>
              </>
            )}
          </div>

          {/* Itemized Cost Breakdown Box */}
          <div className="p-4 rounded-input bg-surface border border-line-soft space-y-2 text-xs">
            <div className="flex items-center justify-between pb-1.5 border-b border-line-soft font-bold text-text">
              <span>Itemized Inclusions</span>
              <button
                type="button"
                onClick={() => setShowBreakdownModal(!showBreakdownModal)}
                className="text-accent underline hover:text-accent-hover font-semibold cursor-pointer"
              >
                {showBreakdownModal ? 'Hide details' : 'View details'}
              </button>
            </div>

            {breakdown.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-text-2">
                <span>{item.label}</span>
                <span className="font-semibold text-text tabular-nums">
                  {item.amount === 0 ? 'Included' : item.amount > 0 ? `+₹${item.amount.toLocaleString('en-IN')}` : `-₹${Math.abs(item.amount).toLocaleString('en-IN')}`}
                </span>
              </div>
            ))}

            <div className="pt-2 border-t border-line-soft flex items-center justify-between text-xs font-bold text-accent">
              <span>Interstate Hill Taxes & Driver Night Stay</span>
              <span>✓ All Included</span>
            </div>
          </div>

          {/* Active Customisation Summary */}
          <div className="space-y-2 text-xs text-text-2 border-t border-line-soft pt-4">
            <div className="flex items-start justify-between gap-2">
              <span className="text-text-3">Cab & Chauffeur:</span>
              <strong className="text-text font-semibold text-right">{vehicleName}</strong>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="text-text-3">Meal Plan:</span>
              <strong className="text-text font-semibold text-right">{mealPlanName}</strong>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="text-text-3">Pickup / Ending:</span>
              <strong className="text-text font-semibold text-right capitalize">{pickupCity} (Same Drop City)</strong>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="text-text-3">Stay Tiers:</span>
              <strong className="text-text font-semibold text-right">{hotelSummary}</strong>
            </div>
          </div>

          <p className="text-[11px] text-[#5B4710] bg-notice-bg border border-notice-line rounded-input px-3 py-2 leading-snug">
            <strong>Delhi / Chandigarh Rate Basis:</strong> Shown fare applies to Delhi or Chandigarh pickup &amp; drop. Different pickup cities/states will reflect updated distance pricing.
          </p>

          {/* Primary Action Buttons */}
          <div className="space-y-2.5 pt-1">
            <a
              href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-semibold hover:bg-accent-hover transition-colors shadow-sh-1 flex items-center justify-center gap-2 cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              <span>Inquire on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => setIsInquiryOpen(true)}
              className="w-full min-h-[48px] h-[48px] rounded-btn border border-line hover:border-text text-text text-sm font-semibold hover:bg-surface transition-all cursor-pointer flex items-center justify-center"
            >
              Request Free Callback / Quote
            </button>
          </div>

          {/* Reassurance Guarantee Footer */}
          <div className="pt-2 text-center text-xs text-text-3 space-y-1">
            <p>✓ Hotels (PDF sent on confirm), Breakfast &amp; Dinner, Tolls &amp; Parking</p>
            <p>✓ Lunch, activity &amp; entry tickets (e.g. monasteries) excluded</p>
          </div>

        </div>
      </aside>

      {/* ── MOBILE STICKY BOTTOM BAR (< 1024px) ─────────────────────────────── */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-line-soft px-3 sm:px-4 py-3 safe-pb shadow-sh-2">
        <div className="container-page flex items-center justify-between gap-2">
          <div className="min-w-0">
            {manualQuoteNotice ? (
              <div>
                <span className="text-sm font-bold text-text block">Quote on Request</span>
                <p className="text-xs text-text-2 truncate">Request free quote for stay dates/occupancy</p>
              </div>
            ) : (
              <>
                <div className="flex items-baseline gap-1">
                  <span className="text-lg sm:text-xl font-extrabold text-text tabular-nums">
                    ₹{perPersonPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-text-2 font-normal">/ pax</span>
                </div>
                <p className="text-xs text-text-2 font-medium truncate">
                  Total: <strong className="text-text tabular-nums">₹{partyTotalPrice.toLocaleString('en-IN')}</strong>
                </p>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsInquiryOpen(true)}
              className="px-3 sm:px-3.5 min-h-[44px] h-[44px] rounded-btn border border-text bg-white text-xs sm:text-sm font-semibold text-text hover:bg-surface cursor-pointer"
            >
              Free Quote
            </button>

            <a
              href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 sm:px-4 min-h-[44px] h-[44px] rounded-btn bg-accent text-white text-xs sm:text-sm font-semibold flex items-center gap-1 shadow-sm"
            >
              <span>WhatsApp</span>
              <span>→</span>
            </a>
          </div>
        </div>
      </div>

      {/* Inquiry Modal */}
      <InquiryModal
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
        packageName={packageName}
        durationText={durationText}
        pickupCity={pickupCity}
        travelDate={travelDate}
        travellersSummary={travellersSummary}
        pricePerPerson={perPersonPrice}
        totalPartyPrice={partyTotalPrice}
        selectedSummary={selectedSummary}
      />
    </>
  );
};
