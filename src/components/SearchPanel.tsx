import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  REGIONS,
  RegionId,
  getOrderedDepartures,
  checkSeasonalNotice,
} from '../data/destinations';
import { trackSearchSubmit } from '../utils/tracking';
import { LocationCards } from './LocationCards';

export interface SearchState {
  region: RegionId;
  destinations: string[];
  from: string;
  date: string;
  flex: boolean;
  adults: number;
  children: number;
  rooms: number;
  duration: '3-5' | '6-8' | '9-12' | 'flexible';
}

const STORAGE_KEY = 'aadiyatra_search_state';

const DEFAULT_STATE: SearchState = {
  region: 'himachal',
  destinations: [],
  from: 'delhi',
  date: '',
  flex: false,
  adults: 2,
  children: 0,
  rooms: 1,
  duration: 'flexible',
};

interface SearchPanelProps {
  initialRegion?: RegionId;
}

export const SearchPanel: React.FC<SearchPanelProps> = ({ initialRegion }) => {
  const navigate = useNavigate();

  // Load from sessionStorage if available to preserve back button state
  const [state, setState] = useState<SearchState>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved);
      } catch {
        // Fallback to default
      }
    }
    return DEFAULT_STATE;
  });

  // Active popover ('destination' | 'departure' | 'date' | 'travellers' | 'duration' | null)
  const [activePopover, setActivePopover] = useState<string | null>(null);
  const [destinationError, setDestinationError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const prevInitialRegionRef = useRef(initialRegion);

  useEffect(() => {
    if (initialRegion && initialRegion !== prevInitialRegionRef.current) {
      prevInitialRegionRef.current = initialRegion;
      setState(prev => ({
        ...prev,
        region: initialRegion,
        destinations: [],
      }));
    }
  }, [initialRegion]);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignored
    }
  }, [state]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePopover(null);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setActivePopover(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleToggleDestination = (destId: string, regionId: RegionId) => {
    setDestinationError(null);
    setState(prev => {
      const currentRegion = prev.destinations.length > 0 ? prev.region : regionId;
      if (currentRegion !== regionId) {
        const isDoDham = destId === 'kedarnath-badrinath';
        return {
          ...prev,
          region: regionId,
          destinations: [destId],
          from: isDoDham ? 'haridwar' : prev.from,
        };
      }

      const exists = prev.destinations.includes(destId);
      const updated = exists
        ? prev.destinations.filter(d => d !== destId)
        : [...prev.destinations, destId];

      const isDoDhamSelected = updated.includes('kedarnath-badrinath');
      const newFrom = isDoDhamSelected ? 'haridwar' : prev.from;

      return {
        ...prev,
        region: regionId,
        destinations: updated,
        from: newFrom,
      };
    });
  };

  const updateAdults = (delta: number) => {
    setState(prev => {
      const newAdults = Math.max(1, prev.adults + delta);
      const suggestedRooms = Math.max(1, Math.ceil((newAdults + prev.children * 0.5) / 2));
      return {
        ...prev,
        adults: newAdults,
        rooms: suggestedRooms,
      };
    });
  };

  const updateChildren = (delta: number) => {
    setState(prev => {
      const newChildren = Math.max(0, prev.children + delta);
      const suggestedRooms = Math.max(1, Math.ceil((prev.adults + newChildren * 0.5) / 2));
      return {
        ...prev,
        children: newChildren,
        rooms: suggestedRooms,
      };
    });
  };

  const updateRooms = (delta: number) => {
    setState(prev => ({
      ...prev,
      rooms: Math.max(1, prev.rooms + delta),
    }));
  };

  const seasonalNotice = checkSeasonalNotice(state.destinations, state.date);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();

    if (state.destinations.length === 0) {
      setDestinationError('Please select at least one destination to explore holidays.');
      setActivePopover('destination');
      return;
    }

    const params = new URLSearchParams();
    params.set('region', state.region);
    params.set('dest', state.destinations.join(','));
    params.set('from', state.from);
    if (state.date) params.set('date', state.date);
    params.set('flex', state.flex ? '1' : '0');
    params.set('adults', String(state.adults));
    params.set('children', String(state.children));
    params.set('rooms', String(state.rooms));
    params.set('duration', state.duration);

    trackSearchSubmit({
      region: state.region,
      destinations: state.destinations,
      departure: state.from,
      travelDate: state.date,
      isFlexible: state.flex,
      adults: state.adults,
      children: state.children,
      rooms: state.rooms,
      duration: state.duration,
    });

    navigate(`/packages?${params.toString()}`);
  }, [state, navigate]);

  const allDestinations = REGIONS.flatMap(r => r.destinations);
  const selectedDestNames = state.destinations
    .map(id => allDestinations.find(d => d.id === id)?.name)
    .filter(Boolean);
  const destinationSummary = selectedDestNames.length > 0
    ? selectedDestNames.join(', ')
    : 'Select destinations';

  const travellersSummary = `${state.adults} adult${state.adults > 1 ? 's' : ''}${
    state.children > 0 ? `, ${state.children} kid${state.children > 1 ? 's' : ''}` : ''
  } · ${state.rooms} room${state.rooms > 1 ? 's' : ''}`;

  const dateSummary = state.flex
    ? 'Dates are flexible'
    : state.date
    ? new Date(state.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Choose date';

  const departureOptions = getOrderedDepartures(state.destinations);
  const currentDepartureLabel = departureOptions.find(d => d.id === state.from)?.label || 'Delhi';
  const todayIso = new Date().toISOString().split('T')[0];

  return (
    <div id="search-panel" ref={panelRef} className="relative z-30 container-page -mt-16 sm:-mt-20">
      <form
        onSubmit={handleSubmit}
        aria-label="Himalayan Holiday Package Search"
        className="bg-white border border-line-soft rounded-2xl lg:rounded-searchPill p-2.5 sm:p-3 shadow-sh-2"
      >
        {/* Desktop Layout: Horizontal Row (Pill Style, Radius 32px) */}
        <div className="hidden lg:grid grid-cols-[1.3fr_0.9fr_1fr_1.1fr_0.9fr_auto] gap-1 xl:gap-2 items-center divide-x divide-line-soft">

          {/* 1. Where to? */}
          <div className={`relative px-3.5 py-1 min-w-0 ${activePopover === 'destination' ? 'z-40' : 'z-10'}`}>
            <button
              type="button"
              onClick={() => setActivePopover(activePopover === 'destination' ? null : 'destination')}
              aria-expanded={activePopover === 'destination'}
              aria-haspopup="dialog"
              className="w-full text-left focus-visible:ring-2 focus-visible:ring-text rounded-lg p-1 group cursor-pointer"
            >
              <span className="block text-xs font-bold text-text-2 uppercase tracking-wider">
                Where to?
              </span>
              <span className={`block text-base truncate mt-0.5 ${
                state.destinations.length > 0 ? 'text-accent font-bold' : 'text-text-3 font-semibold'
              }`}>
                {destinationSummary}
              </span>
            </button>

            {/* Destination Popover Desktop */}
            {activePopover === 'destination' && (
              <div className="absolute left-0 top-[calc(100%+14px)] w-[580px] sm:w-[620px] max-w-[92vw] bg-white border border-line-soft rounded-card p-5 shadow-sh-2 z-50 animate-fade-in">
                <LocationCards
                  selectedDestinations={state.destinations}
                  activeRegion={state.region}
                  onRegionChange={reg => setState(prev => ({ ...prev, region: reg }))}
                  onToggleDestination={handleToggleDestination}
                  onClearSelection={() => setState(prev => ({ ...prev, destinations: [] }))}
                  onDone={() => setActivePopover(null)}
                  destinationError={destinationError}
                />
              </div>
            )}
          </div>

          {/* 2. Departing from */}
          <div className={`relative px-3.5 py-1 min-w-0 ${activePopover === 'departure' ? 'z-40' : 'z-10'}`}>
            <button
              type="button"
              onClick={() => setActivePopover(activePopover === 'departure' ? null : 'departure')}
              aria-expanded={activePopover === 'departure'}
              className="w-full text-left focus-visible:ring-2 focus-visible:ring-text rounded-lg p-1 cursor-pointer"
            >
              <span className="block text-xs font-bold text-text-2 uppercase tracking-wider">
                Departing from
              </span>
              <span className="block text-base font-semibold text-text truncate mt-0.5">
                {currentDepartureLabel}
              </span>
            </button>

            {/* Departure Popover Desktop */}
            {activePopover === 'departure' && (
              <div className="absolute left-0 top-[calc(100%+14px)] w-64 bg-white border border-line-soft rounded-card p-3 shadow-sh-2 z-50 animate-fade-in">
                <p className="text-xs font-bold text-text-3 uppercase tracking-wider px-2 pb-2">
                  Departure city
                </p>
                <div className="space-y-1">
                  {departureOptions.map(dep => (
                    <button
                      key={dep.id}
                      type="button"
                      onClick={() => {
                        setState(prev => ({ ...prev, from: dep.id }));
                        setActivePopover(null);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-btn text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                        state.from === dep.id
                          ? 'bg-accent/10 text-accent font-bold'
                          : 'text-text hover:bg-surface'
                      }`}
                    >
                      <span>{dep.label}</span>
                      {state.from === dep.id && <span>✓</span>}
                    </button>
                  ))}
                </div>
                {state.from === 'other' && (
                  <p className="mt-2 text-xs text-text-2 bg-surface p-2.5 rounded-lg border border-line-soft">
                    We will confirm availability and price.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 3. Travel date */}
          <div className={`relative px-3.5 py-1 min-w-0 ${activePopover === 'date' ? 'z-40' : 'z-10'}`}>
            <button
              type="button"
              onClick={() => setActivePopover(activePopover === 'date' ? null : 'date')}
              aria-expanded={activePopover === 'date'}
              className="w-full text-left focus-visible:ring-2 focus-visible:ring-text rounded-lg p-1 cursor-pointer"
            >
              <span className="block text-xs font-bold text-text-2 uppercase tracking-wider">
                Travel date
              </span>
              <span className="block text-base font-semibold text-text truncate mt-0.5">
                {dateSummary}
              </span>
            </button>

            {/* Date Popover Desktop */}
            {activePopover === 'date' && (
              <div className="absolute left-0 top-[calc(100%+14px)] w-80 bg-white border border-line-soft rounded-card p-4 shadow-sh-2 z-50 animate-fade-in">
                <p className="text-sm font-bold text-text mb-3">When are you travelling?</p>
                
                {/* Quick Date Options */}
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setState(prev => ({ ...prev, flex: true, date: '' }));
                      setActivePopover(null);
                    }}
                    className={`px-3 py-2 rounded-btn text-xs font-semibold text-center border transition-all cursor-pointer ${
                      state.flex
                        ? 'bg-accent text-white border-accent shadow-sm'
                        : 'bg-surface hover:bg-surface/80 border-line-soft text-text'
                    }`}
                  >
                    Dates Flexible
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      // Saturday of this/upcoming week
                      const now = new Date();
                      const satOffset = ((6 - now.getDay() + 7) % 7) || 7;
                      const sat = new Date(now.setDate(now.getDate() + satOffset)).toISOString().split('T')[0];
                      setState(prev => ({ ...prev, date: sat, flex: false }));
                      setActivePopover(null);
                    }}
                    className="px-3 py-2 rounded-btn text-xs font-semibold text-center border border-line-soft bg-surface hover:bg-surface/80 text-text transition-all cursor-pointer"
                  >
                    This Weekend
                  </button>
                </div>

                <div className="mb-4">
                  <label htmlFor="travel-date-picker-desktop" className="block text-xs text-text-2 mb-1.5 font-medium">Or pick exact calendar date</label>
                  <input
                    id="travel-date-picker-desktop"
                    type="date"
                    min={todayIso}
                    value={state.date}
                    disabled={state.flex}
                    onChange={e => setState(prev => ({ ...prev, date: e.target.value, flex: false }))}
                    className="w-full border border-line-soft rounded-input px-3 py-2 text-base font-medium text-text bg-white disabled:opacity-40 cursor-pointer"
                  />
                </div>

                <div className="pt-3 border-t border-line-soft flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.flex}
                      onChange={e => setState(prev => ({ ...prev, flex: e.target.checked, date: e.target.checked ? '' : prev.date }))}
                      className="w-4 h-4 rounded text-accent focus:ring-accent accent-accent cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-text">Dates flexible</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setActivePopover(null)}
                    className="min-h-[38px] px-4 py-1.5 rounded-btn bg-accent text-white text-xs font-semibold hover:bg-accent-hover cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 4. Travellers */}
          <div className={`relative px-3.5 py-1 min-w-0 ${activePopover === 'travellers' ? 'z-40' : 'z-10'}`}>
            <button
              type="button"
              onClick={() => setActivePopover(activePopover === 'travellers' ? null : 'travellers')}
              aria-expanded={activePopover === 'travellers'}
              className="w-full text-left focus-visible:ring-2 focus-visible:ring-text rounded-lg p-1 cursor-pointer"
            >
              <span className="block text-xs font-bold text-text-2 uppercase tracking-wider">
                Travellers
              </span>
              <span className="block text-base font-semibold text-text truncate mt-0.5">
                {travellersSummary}
              </span>
            </button>

            {/* Travellers Popover Desktop */}
            {activePopover === 'travellers' && (
              <div className="absolute left-0 top-[calc(100%+14px)] w-72 bg-white border border-line-soft rounded-card p-4 shadow-sh-2 z-50 animate-fade-in space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-text">Adults</p>
                    <p className="text-xs text-text-2">Ages 12+</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => updateAdults(-1)}
                      disabled={state.adults <= 1}
                      className="w-8 h-8 rounded-full border border-line-soft flex items-center justify-center text-sm font-bold disabled:opacity-30 hover:bg-surface cursor-pointer"
                    >
                      –
                    </button>
                    <span className="w-5 text-center text-sm font-bold text-text">{state.adults}</span>
                    <button
                      type="button"
                      onClick={() => updateAdults(1)}
                      className="w-8 h-8 rounded-full border border-line-soft flex items-center justify-center text-sm font-bold hover:bg-surface cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-text">Children</p>
                    <p className="text-xs text-text-2">Ages 0–11</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => updateChildren(-1)}
                      disabled={state.children <= 0}
                      className="w-8 h-8 rounded-full border border-line-soft flex items-center justify-center text-sm font-bold disabled:opacity-30 hover:bg-surface cursor-pointer"
                    >
                      –
                    </button>
                    <span className="w-5 text-center text-sm font-bold text-text">{state.children}</span>
                    <button
                      type="button"
                      onClick={() => updateChildren(1)}
                      className="w-8 h-8 rounded-full border border-line-soft flex items-center justify-center text-sm font-bold hover:bg-surface cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-line-soft">
                  <div>
                    <p className="text-sm font-bold text-text">Rooms</p>
                    <p className="text-xs text-text-2">Auto-suggested</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => updateRooms(-1)}
                      disabled={state.rooms <= 1}
                      className="w-8 h-8 rounded-full border border-line-soft flex items-center justify-center text-sm font-bold disabled:opacity-30 hover:bg-surface cursor-pointer"
                    >
                      –
                    </button>
                    <span className="w-5 text-center text-sm font-bold text-text">{state.rooms}</span>
                    <button
                      type="button"
                      onClick={() => updateRooms(1)}
                      className="w-8 h-8 rounded-full border border-line-soft flex items-center justify-center text-sm font-bold hover:bg-surface cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="pt-2 text-right">
                  <button
                    type="button"
                    onClick={() => setActivePopover(null)}
                    className="min-h-[40px] px-5 py-2 rounded-btn bg-accent text-white text-xs font-semibold hover:bg-accent-hover cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 5. Duration */}
          <div className={`relative px-3.5 py-1 min-w-0 ${activePopover === 'duration' ? 'z-40' : 'z-10'}`}>
            <button
              type="button"
              onClick={() => setActivePopover(activePopover === 'duration' ? null : 'duration')}
              aria-expanded={activePopover === 'duration'}
              className="w-full text-left focus-visible:ring-2 focus-visible:ring-text rounded-lg p-1 cursor-pointer"
            >
              <span className="block text-xs font-bold text-text-2 uppercase tracking-wider">
                Duration
              </span>
              <span className="block text-base font-semibold text-text truncate mt-0.5">
                {state.duration === 'flexible' ? 'Flexible' : `${state.duration} days`}
              </span>
            </button>

            {/* Duration Popover Desktop */}
            {activePopover === 'duration' && (
              <div className="absolute right-0 top-[calc(100%+14px)] w-64 bg-white border border-line-soft rounded-card p-4 shadow-sh-2 z-50 animate-fade-in">
                <p className="text-xs font-bold text-text-3 uppercase tracking-wider px-1 pb-2.5">
                  Trip duration
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'flexible', label: 'Flexible', desc: 'Any length' },
                    { id: '3-5', label: '3–5 days', desc: 'Quick getaway' },
                    { id: '6-8', label: '6–8 days', desc: 'Standard week' },
                    { id: '9-12', label: '9–12 days', desc: 'Grand circuit' },
                  ].map(dur => (
                    <button
                      key={dur.id}
                      type="button"
                      onClick={() => {
                        setState(prev => ({ ...prev, duration: dur.id as any }));
                        setActivePopover(null);
                      }}
                      className={`min-h-[50px] p-2.5 rounded-btn text-left transition-all cursor-pointer border ${
                        state.duration === dur.id
                          ? 'bg-accent text-white border-accent shadow-sm'
                          : 'bg-surface text-text hover:bg-line-soft/80 border-line-soft'
                      }`}
                    >
                      <span className="block text-xs font-bold">{dur.label}</span>
                      <span className={`block text-[11px] mt-0.5 ${state.duration === dur.id ? 'text-white/80' : 'text-text-3'}`}>
                        {dur.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Primary Submit Button: ALWAYS VISIBLE */}
          <div className="pl-2 shrink-0">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-semibold hover:bg-accent-hover transition-colors shadow-sh-1 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span className="hidden xl:inline">Explore packages</span>
              <span className="xl:hidden">Explore</span>
            </button>
          </div>

        </div>

        {/* Mobile Layout: Stacked Fields Card */}
        <div className="lg:hidden space-y-2">
          <button
            type="button"
            onClick={() => setActivePopover('destination')}
            className="w-full text-left p-3.5 rounded-card bg-surface hover:bg-line-soft transition-colors flex items-center justify-between"
          >
            <div className="flex-1 pr-2">
              <span className="block text-xs font-bold text-text-2 uppercase tracking-wider">Where to?</span>
              {state.destinations.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {selectedDestNames.map(name => (
                    <span key={name} className="px-2.5 py-0.5 rounded-pill bg-accent-soft text-accent text-xs font-bold inline-flex items-center gap-1">
                      <span>✓</span> {name}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="block text-base font-semibold text-text-3 mt-0.5">
                  Select destinations
                </span>
              )}
            </div>
            <span className="text-xs text-accent font-bold px-2 py-1 rounded-md bg-white border border-line-soft shrink-0">
              {state.destinations.length > 0 ? 'Edit' : 'Select'}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActivePopover('departure')}
              className="text-left p-3.5 rounded-card bg-surface hover:bg-line-soft transition-colors"
            >
              <span className="block text-xs font-bold text-text-2 uppercase tracking-wider">From</span>
              <span className="block text-sm font-semibold text-text truncate mt-0.5">
                {currentDepartureLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActivePopover('date')}
              className="text-left p-3.5 rounded-card bg-surface hover:bg-line-soft transition-colors"
            >
              <span className="block text-xs font-bold text-text-2 uppercase tracking-wider">When</span>
              <span className="block text-sm font-semibold text-text truncate mt-0.5">
                {dateSummary}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActivePopover('travellers')}
              className="text-left p-3.5 rounded-card bg-surface hover:bg-line-soft transition-colors"
            >
              <span className="block text-xs font-bold text-text-2 uppercase tracking-wider">Who</span>
              <span className="block text-sm font-semibold text-text truncate mt-0.5">
                {state.adults} adult{state.adults > 1 ? 's' : ''} · {state.rooms} rm
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActivePopover('duration')}
              className="text-left p-3.5 rounded-card bg-surface hover:bg-line-soft transition-colors"
            >
              <span className="block text-xs font-bold text-text-2 uppercase tracking-wider">Duration</span>
              <span className="block text-sm font-semibold text-text truncate mt-0.5">
                {state.duration === 'flexible' ? 'Flexible' : `${state.duration} days`}
              </span>
            </button>
          </div>

          <button
            type="submit"
            className="w-full min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-semibold hover:bg-accent-hover transition-colors shadow-sh-1 mt-1 flex items-center justify-center"
          >
            Explore packages
          </button>
        </div>
      </form>

      {/* Season Notice under the panel */}
      {seasonalNotice && (
        <div className="mt-3 p-3.5 bg-notice-bg border border-notice-line rounded-[12px] flex items-start gap-2.5 text-xs text-[#5B4710] animate-fade-in shadow-sm">
          <svg className="w-4 h-4 text-[#8C6D15] shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span className="leading-relaxed font-normal">
            {seasonalNotice}
          </span>
        </div>
      )}

      {/* Mobile Bottom Sheets */}
      {activePopover && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-text/50 backdrop-blur-sm flex flex-col justify-end animate-fade-in"
          onClick={() => setActivePopover(null)}
        >
          <div
            className="w-full bg-white rounded-t-modal p-5 max-h-[85vh] overflow-y-auto shadow-sh-2 safe-pb animate-slide-up"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-line-soft mb-4">
              <h3 className="text-sm font-bold text-text uppercase tracking-wider">
                {activePopover === 'destination' && 'Where to in the Himalayas?'}
                {activePopover === 'departure' && 'Departing From'}
                {activePopover === 'date' && 'Travel Date'}
                {activePopover === 'travellers' && 'Travellers & Rooms'}
                {activePopover === 'duration' && 'Trip Duration'}
              </h3>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                className="text-xs text-text-2 font-bold p-1 hover:text-text"
              >
                Close ✕
              </button>
            </div>

            {/* Bottom sheet content: Destination */}
            {activePopover === 'destination' && (
              <LocationCards
                selectedDestinations={state.destinations}
                activeRegion={state.region}
                onRegionChange={reg => setState(prev => ({ ...prev, region: reg }))}
                onToggleDestination={handleToggleDestination}
                onClearSelection={() => setState(prev => ({ ...prev, destinations: [] }))}
                onDone={() => setActivePopover(null)}
                destinationError={destinationError}
              />
            )}

            {/* Bottom sheet content: Departure */}
            {activePopover === 'departure' && (
              <div className="space-y-2">
                {departureOptions.map(dep => (
                  <button
                    key={dep.id}
                    type="button"
                    onClick={() => {
                      setState(prev => ({ ...prev, from: dep.id }));
                      setActivePopover(null);
                    }}
                    className={`w-full text-left p-3.5 rounded-card text-base font-semibold flex items-center justify-between min-h-[48px] ${
                      state.from === dep.id
                        ? 'bg-accent/10 text-accent border border-accent'
                        : 'bg-surface text-text'
                    }`}
                  >
                    <span>{dep.label}</span>
                    {state.from === dep.id && <span>✓</span>}
                  </button>
                ))}
                {state.from === 'other' && (
                  <p className="text-xs text-text-2 bg-surface p-2.5 rounded-lg border border-line-soft mt-2">
                    We will confirm availability and price.
                  </p>
                )}
              </div>
            )}

            {/* Bottom sheet content: Date */}
            {activePopover === 'date' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setState(prev => ({ ...prev, flex: true, date: '' }));
                      setActivePopover(null);
                    }}
                    className={`p-3 rounded-card text-sm font-semibold text-center border transition-all cursor-pointer ${
                      state.flex
                        ? 'bg-accent text-white border-accent shadow-sm'
                        : 'bg-surface hover:bg-surface/80 border-line-soft text-text'
                    }`}
                  >
                    Dates Flexible
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      const satOffset = ((6 - now.getDay() + 7) % 7) || 7;
                      const sat = new Date(now.setDate(now.getDate() + satOffset)).toISOString().split('T')[0];
                      setState(prev => ({ ...prev, date: sat, flex: false }));
                      setActivePopover(null);
                    }}
                    className="p-3 rounded-card text-sm font-semibold text-center border border-line-soft bg-surface text-text hover:bg-surface/80 transition-all cursor-pointer"
                  >
                    This Weekend
                  </button>
                </div>

                <div>
                  <label htmlFor="travel-date-picker-mobile" className="block text-xs text-text-2 mb-1.5 font-medium">Or pick exact calendar date</label>
                  <input
                    id="travel-date-picker-mobile"
                    type="date"
                    min={todayIso}
                    value={state.date}
                    disabled={state.flex}
                    onChange={e => setState(prev => ({ ...prev, date: e.target.value, flex: false }))}
                    className="w-full border border-line-soft rounded-input p-3 text-base font-medium text-text bg-white disabled:opacity-40 cursor-pointer"
                  />
                </div>
                <label className="flex items-center gap-2.5 p-3 rounded-card bg-surface cursor-pointer min-h-[48px]">
                  <input
                    type="checkbox"
                    checked={state.flex}
                    onChange={e => setState(prev => ({ ...prev, flex: e.target.checked, date: e.target.checked ? '' : prev.date }))}
                    className="w-5 h-5 rounded text-accent accent-accent"
                  />
                  <span className="text-base font-semibold text-text">My dates are flexible</span>
                </label>
                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  className="w-full min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-bold mt-2 flex items-center justify-center cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}

            {/* Bottom sheet content: Travellers */}
            {activePopover === 'travellers' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 rounded-card bg-surface min-h-[52px]">
                  <div>
                    <p className="text-base font-bold text-text">Adults (12+)</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => updateAdults(-1)} className="w-9 h-9 rounded-full border border-line-soft bg-white font-bold flex items-center justify-center text-base">–</button>
                    <span className="w-6 text-center text-base font-bold">{state.adults}</span>
                    <button type="button" onClick={() => updateAdults(1)} className="w-9 h-9 rounded-full border border-line-soft bg-white font-bold flex items-center justify-center text-base">+</button>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-card bg-surface min-h-[52px]">
                  <div>
                    <p className="text-base font-bold text-text">Children (0–11)</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => updateChildren(-1)} className="w-9 h-9 rounded-full border border-line-soft bg-white font-bold flex items-center justify-center text-base">–</button>
                    <span className="w-6 text-center text-base font-bold">{state.children}</span>
                    <button type="button" onClick={() => updateChildren(1)} className="w-9 h-9 rounded-full border border-line-soft bg-white font-bold flex items-center justify-center text-base">+</button>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-card bg-surface min-h-[52px]">
                  <div>
                    <p className="text-base font-bold text-text">Rooms</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => updateRooms(-1)} className="w-9 h-9 rounded-full border border-line-soft bg-white font-bold flex items-center justify-center text-base">–</button>
                    <span className="w-6 text-center text-base font-bold">{state.rooms}</span>
                    <button type="button" onClick={() => updateRooms(1)} className="w-9 h-9 rounded-full border border-line-soft bg-white font-bold flex items-center justify-center text-base">+</button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  className="w-full min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-bold mt-2 flex items-center justify-center"
                >
                  Done
                </button>
              </div>
            )}

            {/* Bottom sheet content: Duration */}
            {activePopover === 'duration' && (
              <div className="space-y-2">
                {(['3-5', '6-8', '9-12', 'flexible'] as const).map(dur => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => {
                      setState(prev => ({ ...prev, duration: dur }));
                      setActivePopover(null);
                    }}
                    className={`w-full min-h-[48px] p-3.5 rounded-card text-base font-semibold text-center flex items-center justify-center ${
                      state.duration === dur
                        ? 'bg-accent text-white'
                        : 'bg-surface text-text'
                    }`}
                  >
                    {dur === 'flexible' ? 'Flexible Duration' : `${dur} Days`}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
