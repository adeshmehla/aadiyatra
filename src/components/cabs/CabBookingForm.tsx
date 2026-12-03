import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUpDown,
  Calendar,
  Clock,
  Users,
  ShieldAlert,
  ArrowRight,
  ChevronDown,
  MapPin,
} from 'lucide-react';
import { CabBookingDraft, getMinAllowedDateString } from '../../features/cabs/types';
import { CustomSelect } from '../ui/CustomSelect';

interface CabBookingFormProps {
  draft: CabBookingDraft;
  onChange: (updater: (prev: CabBookingDraft) => CabBookingDraft) => void;
  minAdvanceHours: number;
  validationError: string | null;
  onSeePrices: () => void;
}

interface LocationOption {
  name: string;
  region: string;
  note?: string;
}

const PICKUP_LOCATIONS: LocationOption[] = [
  { name: 'Delhi', region: 'Delhi NCR', note: 'City pickup (North India hub)' },
  { name: 'Chandigarh', region: 'Chandigarh', note: 'Fastest Himachal gateway' },
  { name: 'Haridwar', region: 'Uttarakhand', note: 'Garhwal & Do Dham gateway' },
  { name: 'Manali', region: 'Himachal Pradesh', note: 'Return drop to plains' },
  { name: 'Shimla', region: 'Himachal Pradesh', note: 'Return drop to plains' },
  { name: 'Dharamshala', region: 'Himachal Pradesh', note: 'Return drop to plains' },
  { name: 'Rishikesh', region: 'Uttarakhand', note: 'Return drop to plains' },
  { name: 'Mussoorie', region: 'Uttarakhand', note: 'Return drop to plains' },
];

const DESTINATION_LOCATIONS: LocationOption[] = [
  { name: 'Manali', region: 'Himachal Pradesh', note: 'Solang, Old Manali & Atal Tunnel' },
  { name: 'Shimla', region: 'Himachal Pradesh', note: 'Kufri, Mashobra & Ridge' },
  { name: 'Kasol', region: 'Himachal Pradesh', note: 'Parvati Valley & Manikaran' },
  { name: 'Dharamshala', region: 'Himachal Pradesh', note: 'McLeod Ganj & Kangra' },
  { name: 'Bir Billing', region: 'Himachal Pradesh', note: 'Paragliding & monasteries' },
  { name: 'Spiti Valley', region: 'Himachal Pradesh', note: 'SUV/Tempo recommended (May–Oct)' },
  { name: 'Mussoorie', region: 'Uttarakhand', note: 'Queen of Hills & Dhanaulti' },
  { name: 'Rishikesh', region: 'Uttarakhand', note: 'Tapovan & riverside stays' },
  { name: 'Haridwar', region: 'Uttarakhand', note: 'Har Ki Pauri' },
  { name: 'Kedarnath & Badrinath', region: 'Uttarakhand', note: 'Sonprayag/Joshimath (May–Oct)' },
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

interface LocationDropdownProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  options: LocationOption[];
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (val: string) => void;
  accentColor?: 'dark' | 'green';
}

const LocationDropdown: React.FC<LocationDropdownProps> = ({
  id,
  label,
  placeholder,
  value,
  options,
  isOpen,
  onOpen,
  onClose,
  onSelect,
}) => {
  const [searchTerm, setSearchTerm] = useState(value);

  useEffect(() => {
    setSearchTerm(value);
  }, [value]);

  const trimmed = searchTerm.trim().toLowerCase();
  const filtered = trimmed
    ? options.filter(
        o =>
          o.name.toLowerCase().includes(trimmed) ||
          o.region.toLowerCase().includes(trimmed)
      )
    : options;

  const exactMatch = options.some(o => o.name.toLowerCase() === trimmed);

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          value={searchTerm}
          onFocus={() => {
            onOpen();
          }}
          onChange={e => {
            const v = e.target.value;
            setSearchTerm(v);
            onSelect(v);
            if (!isOpen) onOpen();
          }}
          placeholder={placeholder}
          className="w-full min-h-[52px] pl-4 pr-10 rounded-input border border-line bg-surface focus:bg-white focus:border-text text-base font-medium text-text placeholder:text-text-3 transition-colors"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Toggle ${label} dropdown`}
          onClick={() => (isOpen ? onClose() : onOpen())}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-text-2 hover:text-text cursor-pointer"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] max-h-64 overflow-y-auto rounded-card border border-line bg-white shadow-sh-2 z-40 divide-y divide-line-soft"
        >
          {filtered.map(opt => {
            const active = opt.name.toLowerCase() === value.trim().toLowerCase();
            return (
              <button
                key={opt.name}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setSearchTerm(opt.name);
                  onSelect(opt.name);
                  onClose();
                }}
                className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface transition-colors cursor-pointer ${
                  active ? 'bg-accent-soft/60' : ''
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <MapPin className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <strong className="text-sm font-semibold text-text block truncate">
                      {opt.name}
                    </strong>
                    {opt.note && (
                      <span className="text-xs text-text-2 block truncate">
                        {opt.note}
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-xs font-medium text-text-3 shrink-0">
                  {opt.region}
                </span>
              </button>
            );
          })}

          {!exactMatch && searchTerm.trim().length > 1 && (
            <button
              type="button"
              onClick={() => {
                onSelect(searchTerm.trim());
                onClose();
              }}
              className="w-full text-left px-4 py-3 bg-surface/60 hover:bg-surface text-sm font-semibold text-accent cursor-pointer"
            >
              Use custom location: “{searchTerm.trim()}”
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const CabBookingForm: React.FC<CabBookingFormProps> = ({
  draft,
  onChange,
  minAdvanceHours,
  validationError,
  onSeePrices,
}) => {
  const minDate = getMinAllowedDateString(minAdvanceHours);
  const [openDropdown, setOpenDropdown] = useState<'pickup' | 'destination' | null>(null);
  const routeContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (routeContainerRef.current && !routeContainerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const swapCities = () => {
    setOpenDropdown(null);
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
      {/* Top Row: Segmented Journey Switch + Advance Badge */}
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

      {/* Uber-Style Connected Pickup ● ──> ■ Destination Dropdown Stack */}
      <div ref={routeContainerRef} className="relative flex items-stretch gap-3">
        <div className="flex flex-col items-center py-5 shrink-0" aria-hidden="true">
          <span className="w-3 h-3 rounded-full bg-text ring-4 ring-surface" />
          <span className="w-[2px] flex-1 bg-text/25 my-1" />
          <span className="w-3 h-3 rounded-sm bg-accent ring-4 ring-accent-soft" />
        </div>

        <div className="flex-1 space-y-3 min-w-0">
          <div className={openDropdown === 'pickup' ? 'relative z-40' : 'relative z-10'}>
            <LocationDropdown
              id="uber-pickup"
              label="Pickup city"
              placeholder="Select pickup city (Delhi, Chandigarh, Haridwar...)"
              value={draft.pickup}
              options={PICKUP_LOCATIONS}
              isOpen={openDropdown === 'pickup'}
              onOpen={() => setOpenDropdown('pickup')}
              onClose={() => setOpenDropdown(null)}
              onSelect={val => onChange(prev => ({ ...prev, pickup: val }))}
            />
          </div>

          <div className={openDropdown === 'destination' ? 'relative z-40' : 'relative z-10'}>
            <LocationDropdown
              id="uber-dest"
              label="Destination city"
              placeholder="Select destination (Manali, Shimla, Kasol...)"
              value={draft.destination}
              options={DESTINATION_LOCATIONS}
              isOpen={openDropdown === 'destination'}
              onOpen={() => setOpenDropdown('destination')}
              onClose={() => setOpenDropdown(null)}
              onSelect={val => onChange(prev => ({ ...prev, destination: val }))}
            />
          </div>
        </div>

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

      {/* Quick Corridors */}
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_ROUTES.map(r => {
          const isCurrent =
            draft.pickup.trim().toLowerCase() === r.p.toLowerCase() &&
            draft.destination.trim().toLowerCase() === r.d.toLowerCase();
          return (
            <button
              key={`${r.p}-${r.d}`}
              type="button"
              onClick={() => {
                setOpenDropdown(null);
                onChange(prev => ({ ...prev, pickup: r.p, destination: r.d }));
              }}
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

      {/* Date, Return/Time, and Travellers */}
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
            <CustomSelect
              id="uber-time"
              value={draft.pickupTime}
              onChange={val => onChange(prev => ({ ...prev, pickupTime: val }))}
              options={[
                { value: '05:00 AM', label: '05:00 AM', description: 'Early morning departure' },
                { value: '06:00 AM', label: '06:00 AM', description: 'Beats highway traffic' },
                { value: '07:00 AM', label: '07:00 AM' },
                { value: '08:00 AM', label: '08:00 AM', badge: 'Popular' },
                { value: '09:00 AM', label: '09:00 AM' },
                { value: '10:00 AM', label: '10:00 AM' },
                { value: '08:00 PM (Overnight)', label: '08:00 PM (Overnight)', description: 'Overnight hill transit' },
                { value: '09:00 PM (Overnight)', label: '09:00 PM (Overnight)', description: 'Overnight hill transit' },
              ]}
            />
          </div>
        )}
      </div>

      {/* Travellers Row */}
      <div className="p-3.5 rounded-input border border-line bg-surface/70 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-accent shrink-0" />
          <div>
            <span className="text-sm font-semibold text-text block">Travellers</span>
            <span className="text-xs text-text-2">Auto-filters fitting cabs below</span>
          </div>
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
