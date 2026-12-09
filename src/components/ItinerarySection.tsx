import React, { useState } from 'react';
import { ItineraryDay } from '../data/itineraries';

interface ItinerarySectionProps {
  days: ItineraryDay[];
  currentMealPlan: 'room-only' | 'breakfast' | 'breakfast-dinner';
  extraNightsCount: number;
}

export const ItinerarySection: React.FC<ItinerarySectionProps> = ({
  days,
  currentMealPlan,
  extraNightsCount,
}) => {
  // Day 1 open by default
  const [openDays, setOpenDays] = useState<number[]>([1]);

  const toggleDay = (dayNum: number) => {
    setOpenDays(prev =>
      prev.includes(dayNum) ? prev.filter(d => d !== dayNum) : [...prev, dayNum]
    );
  };

  const expandAll = () => {
    setOpenDays(days.map(d => d.dayNumber));
  };

  const collapseAll = () => {
    setOpenDays([]);
  };

  const getMealSummaryForDay = (dayNum: number, isLastDay: boolean) => {
    if (currentMealPlan === 'room-only') return 'No meals included (Room Only)';
    if (currentMealPlan === 'breakfast') {
      return dayNum === 1 ? 'Meals on own (Lunch & Dinner excluded)' : 'Hot Breakfast Included (Lunch & Dinner excluded)';
    }
    // breakfast-dinner
    if (dayNum === 1) return 'Evening Dinner Included at Hotel (Lunch excluded)';
    if (isLastDay) return 'Morning Breakfast Included at Hotel (Lunch excluded)';
    return 'Daily Breakfast & Evening Dinner Included (Lunch excluded)';
  };

  return (
    <section id="itinerary" className="space-y-6 scroll-mt-24">
      {/* Head */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-2 border-b border-line-soft">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-text tracking-tight">
            Detailed Day-by-Day Itinerary
          </h2>
          <p className="mt-1 text-base text-text-2">
            Paced realistically for mountain curves, viewpoints, and scenic breaks.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={expandAll}
            className="text-xs font-semibold text-accent hover:underline cursor-pointer"
          >
            Expand all
          </button>
          <span className="text-line text-xs">·</span>
          <button
            type="button"
            onClick={collapseAll}
            className="text-xs font-semibold text-text-2 hover:text-text underline cursor-pointer"
          >
            Collapse all
          </button>
        </div>
      </div>

      {/* Realistic Hill Drive-Time Disclaimer */}
      <div className="p-4 rounded-card bg-notice-bg border border-notice-line text-xs sm:text-sm text-[#5B4710] flex items-start gap-3">
        <span className="text-base leading-none mt-0.5 shrink-0" aria-hidden="true">⏱️</span>
        <div className="space-y-1">
          <strong className="font-bold text-[#44350B] block">
            Note on Estimated Hill Driving Timings
          </strong>
          <p className="leading-relaxed">
            All travel hours shown below are <strong>estimated times</strong> calibrated for mountain terrain. Hilly roads take noticeably longer than plain highways, and actual durations may shift depending on local weather, rain/snowfall, hill traffic, or BRO road maintenance.
          </p>
        </div>
      </div>

      {/* Accordion List with Vertical Timeline */}
      <div className="relative pl-6 sm:pl-8 space-y-4">
        {/* Vertical Timeline Rule */}
        <div className="absolute left-[11px] sm:left-[15px] top-4 bottom-4 w-0.5 bg-line-soft" />

        {days.map((day, idx) => {
          const isOpen = openDays.includes(day.dayNumber);
          const isLastDay = idx === days.length - 1;
          const mealText = getMealSummaryForDay(day.dayNumber, isLastDay);

          return (
            <div key={day.dayNumber} className="relative">
              {/* Timeline Indicator Dot */}
              <div
                className={`absolute -left-[24px] sm:-left-[32px] top-4 w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-extrabold transition-all z-10 ${
                  isOpen
                    ? 'border-accent bg-accent text-white shadow-xs'
                    : 'border-line-soft bg-white text-text-2'
                }`}
              >
                {day.dayNumber}
              </div>

              {/* Accordion Card */}
              <div
                className={`rounded-card border transition-all ${
                  isOpen
                    ? 'border-line bg-white shadow-sh-1'
                    : 'border-line-soft bg-surface/50 hover:bg-surface hover:border-line'
                }`}
              >
                {/* Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleDay(day.dayNumber)}
                  className="w-full p-4 sm:p-5 flex items-center justify-between text-left cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <div className="pr-4">
                    <span className="text-xs font-bold text-accent uppercase tracking-wider block">
                      Day {day.dayNumber} · {day.from} to {day.to}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-text mt-0.5 leading-snug">
                      {day.title}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-text-2 mt-1 flex-wrap">
                      <span>{day.drivingTimeHours}</span>
                      <span>·</span>
                      <span>{day.distanceKm} km</span>
                      <span>·</span>
                      <span className="text-text font-medium">Stay: {day.overnight}</span>
                    </div>
                  </div>

                  <span
                    className={`w-8 h-8 rounded-full border border-line-soft flex items-center justify-center text-text-2 text-sm shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 bg-surface' : 'bg-white'
                    }`}
                  >
                    ▼
                  </span>
                </button>

                {/* Expanded Details Body */}
                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-line-soft/80 space-y-4 animate-fade-in">
                    
                    {/* Sightseeing List */}
                    <div>
                      <h4 className="text-xs font-bold text-text-2 uppercase tracking-wider mb-2">
                        Key Visits & Experiences
                      </h4>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-text">
                        {day.sightseeing.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-accent font-bold mt-0.5">✓</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Meal Plan & Overnight */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="p-3 rounded-input bg-surface border border-line-soft text-xs">
                        <span className="text-text-2 block font-medium">Meals on this Day</span>
                        <strong className="text-text font-semibold text-sm">{mealText}</strong>
                      </div>
                      <div className="p-3 rounded-input bg-surface border border-line-soft text-xs">
                        <span className="text-text-2 block font-medium">Overnight Location</span>
                        <strong className="text-text font-semibold text-sm">{day.overnight}</strong>
                      </div>
                    </div>

                    {/* Travel Advice & Road Quality Note */}
                    {day.travelNote && (
                      <div className="p-3.5 rounded-input bg-accent/5 border border-accent/20 flex items-start gap-2.5 text-xs text-text">
                        <span className="text-accent text-sm font-bold">ℹ</span>
                        <p className="leading-relaxed">
                          <strong className="text-accent font-semibold mr-1">Traveler Note:</strong>
                          {day.travelNote}
                        </p>
                      </div>
                    )}

                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Extra Nights Notice if added */}
        {extraNightsCount > 0 && (
          <div className="p-4 rounded-card bg-surface border border-dashed border-accent/40 text-sm text-text flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-accent text-lg">🌙</span>
              <div>
                <strong className="font-bold text-accent">+{extraNightsCount} Extra Night Added</strong>
                <p className="text-xs text-text-2">Enjoy extended leisurely exploration without changing hotels.</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-accent px-2.5 py-1 rounded-pill bg-accent-soft">
              Active Customisation
            </span>
          </div>
        )}
      </div>
    </section>
  );
};
