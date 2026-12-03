import React, { useState, useEffect } from 'react';
import { RegionId, getOrderedDepartures } from '../data/destinations';
import { LocationCards } from './LocationCards';
import { CustomSelect } from './ui/CustomSelect';

interface SearchSheetProps {
  isOpen: boolean;
  onClose: () => void;
  initialValues: {
    region: RegionId;
    destinations: string[];
    from: string;
    date: string;
    flex: boolean;
    adults: number;
    children: number;
    rooms: number;
    duration: string;
  };
  onApplySearch: (values: {
    region: RegionId;
    destinations: string[];
    from: string;
    date: string;
    flex: boolean;
    adults: number;
    children: number;
    rooms: number;
    duration: string;
  }) => void;
}

export const SearchSheet: React.FC<SearchSheetProps> = ({
  isOpen,
  onClose,
  initialValues,
  onApplySearch,
}) => {
  const [form, setForm] = useState(initialValues);

  useEffect(() => {
    if (isOpen) {
      setForm(initialValues);
    }
  }, [isOpen]);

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

  const handleToggleDest = (destId: string, regionId: RegionId) => {
    setForm(prev => {
      const isDoDham = destId === 'kedarnath-badrinath';
      if (prev.region !== regionId) {
        return {
          ...prev,
          region: regionId,
          destinations: [destId],
          from: isDoDham ? 'haridwar' : prev.from,
        };
      }
      const exists = prev.destinations.includes(destId);
      const updated = exists ? prev.destinations.filter(d => d !== destId) : [...prev.destinations, destId];
      const isDoDhamSelected = updated.includes('kedarnath-badrinath');
      return {
        ...prev,
        region: regionId,
        destinations: updated,
        from: isDoDhamSelected ? 'haridwar' : prev.from,
      };
    });
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApplySearch(form);
    onClose();
  };

  const departureOptions = getOrderedDepartures(form.destinations);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-0 sm:pt-20 px-0 sm:px-4 bg-text/50 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-sheet-title"
    >
      <div className="w-full sm:max-w-3xl bg-white sm:rounded-modal h-full sm:h-auto sm:max-h-[85vh] flex flex-col shadow-sh-2 overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line-soft shrink-0">
          <h2 id="search-sheet-title" className="text-base font-semibold text-text">
            Modify Your Trip Search
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-text hover:bg-surface"
            aria-label="Close search editor"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleApply} className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {/* Where to Location Cards */}
          <div>
            <LocationCards
              selectedDestinations={form.destinations}
              activeRegion={form.region}
              onRegionChange={reg => setForm(prev => ({ ...prev, region: reg, destinations: [] }))}
              onToggleDestination={(destId, regionId) => handleToggleDest(destId, regionId)}
              onClearSelection={() => setForm(prev => ({ ...prev, destinations: [] }))}
            />
          </div>

          {/* Departure & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sheet-depart" className="block text-xs font-bold text-text-2 uppercase tracking-wider mb-1.5">Departing from</label>
              <CustomSelect
                id="sheet-depart"
                value={form.from}
                onChange={val => setForm(prev => ({ ...prev, from: val }))}
                options={departureOptions.map(dep => ({
                  value: dep.id,
                  label: dep.label,
                  description: dep.helperText,
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-2 uppercase tracking-wider mb-1.5">Travel Date</label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={form.date}
                disabled={form.flex}
                onChange={e => setForm(prev => ({ ...prev, date: e.target.value, flex: false }))}
                className="w-full border border-line rounded-input p-3 text-base text-text bg-white disabled:opacity-40"
              />
              <label className="flex items-center gap-2 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.flex}
                  onChange={e => setForm(prev => ({ ...prev, flex: e.target.checked, date: e.target.checked ? '' : prev.date }))}
                  className="w-4 h-4 rounded text-accent accent-accent"
                />
                <span className="text-xs text-text-2 font-medium">Dates are flexible</span>
              </label>
            </div>
          </div>

          {/* Travellers & Rooms */}
          <div className="grid grid-cols-3 gap-3 border-t border-line-soft pt-4">
            <div>
              <label className="block text-xs text-text-2 font-medium mb-1">Adults (12+)</label>
              <input
                type="number"
                min="1"
                value={form.adults}
                onChange={e => setForm(prev => ({ ...prev, adults: Math.max(1, Number(e.target.value)) }))}
                className="w-full border border-line rounded-input p-2.5 text-base text-center font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs text-text-2 font-medium mb-1">Children (0–11)</label>
              <input
                type="number"
                min="0"
                value={form.children}
                onChange={e => setForm(prev => ({ ...prev, children: Math.max(0, Number(e.target.value)) }))}
                className="w-full border border-line rounded-input p-2.5 text-base text-center font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs text-text-2 font-medium mb-1">Rooms</label>
              <input
                type="number"
                min="1"
                value={form.rooms}
                onChange={e => setForm(prev => ({ ...prev, rooms: Math.max(1, Number(e.target.value)) }))}
                className="w-full border border-line rounded-input p-2.5 text-base text-center font-semibold"
              />
            </div>
          </div>

          {/* Trip Duration */}
          <div className="border-t border-line-soft pt-4">
            <label className="block text-xs font-bold text-text-2 uppercase tracking-wider mb-2">Trip Duration</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'flexible', label: 'Flexible' },
                { id: '3-5', label: '3–5 days' },
                { id: '6-8', label: '6–8 days' },
                { id: '9-12', label: '9–12 days' },
              ].map(d => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, duration: d.id }))}
                  className={`min-h-[44px] px-3 py-2 rounded-btn text-xs font-semibold transition-all border text-center cursor-pointer ${
                    form.duration === d.id
                      ? 'bg-accent text-white border-accent shadow-sm'
                      : 'bg-surface hover:bg-line-soft border-line-soft text-text'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action */}
          <div className="border-t border-line-soft pt-4 flex justify-end gap-3 safe-pb">
            <button
              type="button"
              onClick={onClose}
              className="px-5 min-h-[52px] h-[52px] rounded-btn text-base font-semibold text-text hover:bg-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-semibold hover:bg-accent-hover shadow-sh-1"
            >
              Update Results
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
