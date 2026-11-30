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
  travellersSummary,
  travelDate,
  pickupCity,
  dropCity,
  vehicleName,
  mealPlanName,
  hotelSummary,
  breakdown,
  selectedSummary,
  onScrollToCustomise,
}) => {
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);

  const whatsappMessage = `Hi ${SITE_CONFIG.brandName}, I am reviewing the "${packageName}" (${durationText}).\n\n• Pickup/Drop: ${pickupCity} to ${dropCity}\n• Travel Date: ${travelDate || 'Flexible'}\n• Party: ${travellersSummary}\n• Estimated Total: ₹${perPersonPrice.toLocaleString('en-IN')} / person (₹${partyTotalPrice.toLocaleString('en-IN')} total)\n• Customisations: ${selectedSummary}\n\nPlease verify live room availability and share next steps.`;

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
              <span className="text-text-3">Pickup / Drop:</span>
              <strong className="text-text font-semibold text-right capitalize">{pickupCity} → {dropCity}</strong>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="text-text-3">Stays:</span>
              <strong className="text-text font-semibold text-right">{hotelSummary}</strong>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="space-y-2.5 pt-2">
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
            <p>✓ 100% verified private cab & hotel allocation</p>
            <p>✓ No hidden parking, toll or driver night charges</p>
          </div>

        </div>
      </aside>

      {/* ── MOBILE STICKY BOTTOM BAR (< 1024px) ─────────────────────────────── */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-line-soft px-4 py-3 safe-pb shadow-sh-2">
        <div className="container-page flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-extrabold text-text tabular-nums">
                ₹{perPersonPrice.toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-text-2 font-normal">/ person</span>
            </div>
            <p className="text-xs text-text-2 font-medium">
              Total: <strong className="text-text tabular-nums">₹{partyTotalPrice.toLocaleString('en-IN')}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onScrollToCustomise}
              className="px-3.5 min-h-[46px] h-[46px] rounded-btn border border-line text-xs font-bold text-text hover:bg-surface"
            >
              Customise
            </button>

            <a
              href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 min-h-[46px] h-[46px] rounded-btn bg-accent text-white text-sm font-bold flex items-center gap-1.5 shadow-sm"
            >
              <span>Inquire</span>
              <span className="text-xs">→</span>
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
