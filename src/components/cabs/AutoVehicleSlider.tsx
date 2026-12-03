import React, { useState, useEffect } from 'react';

export interface VehicleSlide {
  src: string;
  modelLabel: string;
}

interface AutoVehicleSliderProps {
  slides: VehicleSlide[];
  altPrefix: string;
  className?: string;
}

export const AutoVehicleSlider: React.FC<AutoVehicleSliderProps> = ({
  slides,
  altPrefix,
  className = '',
}) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeSlides =
    slides.length > 0
      ? slides
      : [{ src: '/images/hero-image.jpg', modelLabel: 'Private Cab' }];

  useEffect(() => {
    setIndex(0);
  }, [safeSlides.length]);

  useEffect(() => {
    if (safeSlides.length <= 1 || paused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = setInterval(() => {
      setIndex(prev => (prev + 1) % safeSlides.length);
    }, 2800);

    return () => clearInterval(timer);
  }, [safeSlides.length, paused]);

  const current = safeSlides[index % safeSlides.length];

  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-input border border-line-soft bg-white select-none ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Clean studio image viewport with object-contain so full car is always visible */}
      <div className="relative flex-1 min-h-0 w-full bg-white p-2.5 flex items-center justify-center">
        <img
          src={current.src}
          alt={`${altPrefix} - ${current.modelLabel}`}
          className="max-h-full max-w-full w-auto h-auto object-contain transition-opacity duration-300"
          loading="lazy"
        />
      </div>

      {/* Crisp bottom caption strip (never overlaps car tyres/bumper) */}
      <div className="px-2.5 py-1.5 bg-surface border-t border-line-soft flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-semibold text-text truncate">
          {current.modelLabel}
        </span>

        {safeSlides.length > 1 && (
          <div className="flex items-center gap-1 shrink-0" role="tablist" aria-label="Vehicle photos">
            {safeSlides.map((s, idx) => (
              <button
                key={s.src}
                type="button"
                aria-label={`View ${s.modelLabel}`}
                onClick={e => {
                  e.stopPropagation();
                  setIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === index % safeSlides.length
                    ? 'w-4 bg-accent'
                    : 'w-1.5 bg-line hover:bg-text-3'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
