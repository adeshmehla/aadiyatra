import React from 'react';
import { ArrowUpDown, Calendar, Clock, Users, ShieldAlert, ArrowRight } from 'lucide-react';
import { CabBookingDraft, getMinAllowedDateString } from '../../features/cabs/types';

interface CabBookingFormProps {
  draft: CabBookingDraft;
  onChange: (updater: (prev: CabBookingDraft) => CabBookingDraft) => void;
  minAdvanceHours: number;
  validationError: string | null;
  onSeePrices: () => void;
}

const POPULAR_PICKUPS = ['Delhi', 'Chandigarh', 'Haridwar'];
const POPULAR_DESTINATIONS = [
  'Manali',
  'Shimla',
  'Dharamshala',
  'Bir Billing',
  'Kasol',
  'Rishikesh',
  'Mussoorie',
];

const QUICK_ROUTES = [
  { p: 'Delhi', d: 'Manali' },
  { p: 'Delhi', d: 'Shimla' },
  { p: 'Chandigarh', d: 'Manali' },
  { p: 'Delhi', d: 'Dharamshala' },
  { p: 'Chandigarh', d: 'Bir Billing' },
  { p: 'Delhi', d: 'Rishikesh' },
  { p: 'Delhi', d: 'Mussoorie' },
];

export const CabBookingForm: React.FC<CabBookingFormProps> = ({
  draft,
  onChange,
  minAdvanceHours,
  validationError,
  onSeePrices,
}) => {
  const minDate = getMinAllowedDateString(minAdvanceHours);

  const swapCities = () => {
    onChange(prev => ({
      ...prev,
      pickup: prev.destination,
      destination: prev.pickup,
    }));
  };

  return (
    <div
      id="cab-booking-form"
      className="rounded-card border border-line bg-white p-5 sm:p-7 shadow-sh-2 space-y-5"
    >
      {/* Top Row: Uber-style Segmented Journey Switch + Advance Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-grid grid-cols-2 p-1 rounded-btn bg-surface border border-line-soft">
          <button
            type="button"
            onClick={() => onChange(prev => ({ ...prev, journeyType: 'one-way' }))}
            className={`min-h-[42px] px-4 rounded-input text-sm font-semibold transition-all cursor-pointer ${
              draft.journeyType === 'one-way'
                ? 'bg-text text-white shadow-sh-1'
                : 'text-text-2 hover:text-text'
            }`}
          >
            One-Way Drop
          </button>
          <button
            type="button"
            onClick={() => onChange(prev => ({ ...prev, journeyType: 'round-trip' }))}
            className={`min-h-[42px] px-4 rounded-input text-sm font-semibold transition-all cursor-pointer ${
              draft.journeyType === 'round-trip'
                ? 'bg-text text-white shadow-sh-1'
                : 'text-text-2 hover:text-text'
            }`}
          >
            Round Trip
          </button>
        </div>

        <span className="inline-flex items-center px-3 py-1.5 rounded-pill bg-accent-soft text-accent text-xs font-semibold">
          Min. {minAdvanceHours}h advance · Private only
        </span>
      </div>

      {/* Uber-Style Connected Pickup ● ──> ■ Destination Inputs */}
      <div className="relative flex items-stretch gap-3">
        {/* Vertical Dot-Line-Square Indicator */}
        <div className="flex flex-col items-center py-5 shrink-0" aria-hidden="true">
          <span className="w-3 h-3 rounded-full bg-text ring-4 ring-surface" />
          <span className="w-[2px] flex-1 bg-text/25 my-1" />
          <span className="w-3 h-3 rounded-sm bg-accent ring-4 ring-accent-soft" />
        </div>

        <div className="flex-1 space-y-3 min-w-0">
          <div>
            <label htmlFor="uber-pickup" className="sr-only">
              Pickup city
            </label>
            <input
              id="uber-pickup"
              type="text"
              list="uber-pickup-hubs"
              value={draft.pickup}
              onChange={e => onChange(prev => ({ ...prev, pickup: e.target.value }))}
              placeholder="Pickup city (e.g. Delhi, Chandigarh)"
              className="w-full min-h-[52px] px-4 rounded-input border border-line bg-surface focus:bg-white focus:border-text text-base font-medium text-text placeholder:text-text-3 transition-colors"
            />
            <datalist id="uber-pickup-hubs">
              {POPULAR_PICKUPS.map(city => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="uber-dest" className="sr-only">
              Destination city
            </label>
            <input
              id="uber-dest"
              type="text"
              list="uber-dest-hubs"
              value={draft.destination}
              onChange={e => onChange(prev => ({ ...prev, destination: e.target.value }))}
              placeholder="Destination (e.g. Manali, Shimla, Dharamshala)"
              className="w-full min-h-[52px] px-4 rounded-input border border-line bg-surface focus:bg-white focus:border-text text-base font-medium text-text placeholder:text-text-3 transition-colors"
            />
            <datalist id="uber-dest-hubs">
              {POPULAR_DESTINATIONS.map(city => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </div>
        </div>

        {/* Swap Button */}
        <button
          type="button"
          onClick={swapCities}
          aria-label="Swap pickup and destination"
          title="Swap cities"
          className="self-center w-11 h-11 rounded-full border border-line bg-white hover:bg-surface hover:border-text flex items-center justify-center text-text shrink-0 cursor-pointer shadow-sh-1 transition-colors"
        >
          <ArrowUpDown className="w-4 h-4" />
        </button>
      </div>

      {/* Helpful Popular Corridors */}
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_ROUTES.map(r => {
          const isCurrent =
            draft.pickup.trim().toLowerCase() === r.p.toLowerCase() &&
            draft.destination.trim().toLowerCase() === r.d.toLowerCase();
          return (
            <button
              key={`${r.p}-${r.d}`}
              type="button"
              onClick={() => onChange(prev => ({ ...prev, pickup: r.p, destination: r.d }))}
              className={`min-h-[34px] px-3 py-1 rounded-pill border text-xs font-medium transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-text text-white border-text'
                  : 'bg-surface border-line-soft text-text-2 hover:border-text hover:text-text'
              }`}
            >
              {r.p} → {r.d}
            </button>
          );
        })}
      </div>

      {/* Date, Return/Time, and Travellers Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div>
          <label htmlFor="uber-date" className="flex items-center gap-1.5 text-xs font-semibold text-text-2 mb-1.5">
            <Calendar className="w-3.5 h-3.5 text-accent" />
            <span>Pickup date *</span>
          </label>
          <input
            id="uber-date"
            type="date"
            min={minDate}
            value={draft.travelDate}
            onChange={e => onChange(prev => ({ ...prev, travelDate: e.target.value }))}
            className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-surface focus:bg-white text-base text-text"
          />
        </div>

        {draft.journeyType === 'round-trip' ? (
          <div>
            <label htmlFor="uber-return" className="flex items-center gap-1.5 text-xs font-semibold text-text-2 mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-accent" />
              <span>Return date *</span>
            </label>
            <input
              id="uber-return"
              type="date"
              min={draft.travelDate || minDate}
              value={draft.returnDate}
              onChange={e => onChange(prev => ({ ...prev, returnDate: e.target.value }))}
              className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-surface focus:bg-white text-base text-text"
            />
          </div>
        ) : (
          <div>
            <label htmlFor="uber-time" className="flex items-center gap-1.5 text-xs font-semibold text-text-2 mb-1.5">
              <Clock className="w-3.5 h-3.5 text-accent" />
              <span>Pickup time</span>
            </label>
            <select
              id="uber-time"
              value={draft.pickupTime}
              onChange={e => onChange(prev => ({ ...prev, pickupTime: e.target.value }))}
              className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-surface focus:bg-white text-base text-text cursor-pointer"
            >
              {[
                '05:00 AM',
                '06:00 AM',
                '07:00 AM',
                '08:00 AM',
                '09:00 AM',
                '10:00 AM',
                '08:00 PM (Overnight)',
                '09:00 PM (Overnight)',
              ].map(t => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Travellers Row */}
      <div className="p-3.5 rounded-input border border-line bg-surface/70 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-accent shrink-0" />
          <span className="text-sm font-semibold text-text">Travellers</span>
        </div>

        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-text-2">Adults</span>
            <button
              type="button"
              aria-label="Decrease adults"
              onClick={() => onChange(prev => ({ ...prev, adults: Math.max(1, prev.adults - 1) }))}
              className="w-8 h-8 rounded-full border border-line bg-white hover:border-text font-semibold text-text cursor-pointer"
            >
              −
            </button>
            <span className="w-5 text-center text-sm font-bold text-text tabular-nums">
              {draft.adults}
            </span>
            <button
              type="button"
              aria-label="Increase adults"
              onClick={() => onChange(prev => ({ ...prev, adults: Math.min(12, prev.adults + 1) }))}
              className="w-8 h-8 rounded-full border border-line bg-white hover:border-text font-semibold text-text cursor-pointer"
            >
              +
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-text-2">Children</span>
            <button
              type="button"
              aria-label="Decrease children"
              onClick={() => onChange(prev => ({ ...prev, children: Math.max(0, prev.children - 1) }))}
              className="w-8 h-8 rounded-full border border-line bg-white hover:border-text font-semibold text-text cursor-pointer"
            >
              −
            </button>
            <span className="w-5 text-center text-sm font-bold text-text tabular-nums">
              {draft.children}
            </span>
            <button
              type="button"
              aria-label="Increase children"
              onClick={() => onChange(prev => ({ ...prev, children: Math.min(8, prev.children + 1) }))}
              className="w-8 h-8 rounded-full border border-line bg-white hover:border-text font-semibold text-text cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Inline Validation Alert */}
      {validationError && (
        <div
          role="alert"
          className="p-3.5 rounded-input bg-notice-bg border border-notice-line flex items-start gap-2.5 text-sm text-text"
        >
          <ShieldAlert className="w-5 h-5 text-danger shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold text-danger block">Please check your journey details</strong>
            <span>{validationError}</span>
          </div>
        </div>
      )}

      {/* Primary CTA */}
      <button
        type="button"
        onClick={onSeePrices}
        className="w-full min-h-[54px] px-6 rounded-btn bg-accent hover:bg-accent-hover text-white text-base font-semibold shadow-sh-1 flex items-center justify-center gap-2 cursor-pointer transition-colors"
      >
        <span>See Available Cabs & Prices</span>
        <ArrowRight className="w-5 h-5" />
      </button>

      <p className="text-xs text-text-2 text-center">
        Private outstation only — no shared seats, airport transfers, railway station transfers, or last-minute taxis.
      </p>
    </div>
  );
};
