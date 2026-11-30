import React, { useState, useRef } from 'react';
import { IMAGE_SLOTS } from '../data/images';

interface ImageCarouselProps {
  imageSlotIds: string[];
  aspectRatio?: '4/3' | '20/19';
  priorityFirst?: boolean;
  badge?: string;
  className?: string;
}

export const ImageCarousel: React.FC<ImageCarouselProps> = ({
  imageSlotIds,
  aspectRatio = '4/3',
  priorityFirst = false,
  badge,
  className = '',
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const totalImages = imageSlotIds.length;

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex(prev => (prev === 0 ? totalImages - 1 : prev - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex(prev => (prev === totalImages - 1 ? 0 : prev + 1));
  };

  const handleDotClick = (e: React.MouseEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex(index);
  };

  // Current slot or direct image path
  const currentSlotId = imageSlotIds[currentIndex] || imageSlotIds[0];
  const meta = IMAGE_SLOTS[currentSlotId];
  const resolvedSrc = meta ? meta.filePath : (currentSlotId?.startsWith('/') || currentSlotId?.startsWith('http') || currentSlotId?.startsWith('./') ? currentSlotId.replace(/^\.\//, '/') : undefined);
  const resolvedAlt = meta?.altText || 'Himalayan Tour Package Image';

  return (
    <div
      ref={containerRef}
      className={`group/carousel relative w-full overflow-hidden rounded-card select-none ${
        aspectRatio === '4/3' ? 'aspect-[4/3]' : 'aspect-[20/19]'
      } bg-surface ${className}`}
    >
      {/* Photo display with fallback */}
      <div className="relative w-full h-full overflow-hidden">
        {resolvedSrc ? (
          <img
            src={resolvedSrc}
            alt={resolvedAlt}
            loading={priorityFirst && currentIndex === 0 ? 'eager' : 'lazy'}
            decoding={priorityFirst && currentIndex === 0 ? 'sync' : 'async'}
            onError={e => {
              // Hide broken image icon, display styled fallback behind it
              (e.target as HTMLElement).style.display = 'none';
            }}
            className="w-full h-full object-cover transition-transform duration-smooth group-hover:scale-[1.02]"
          />
        ) : null}

        {/* Atmospheric fallback gradient when real photo is not yet uploaded */}
        <div
          className={`absolute inset-0 -z-10 bg-gradient-to-br ${
            meta?.fallbackGradient || 'from-[#245C48] to-[#122A22]'
          } flex flex-col justify-between p-4 text-white/90 transition-transform duration-smooth group-hover:scale-[1.02]`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill bg-black/35 backdrop-blur-sm text-xs font-semibold tracking-wide">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
              {meta?.filePath || 'Photo slot'}
            </span>
          </div>
          <p className="text-xs text-white/80 line-clamp-2 leading-relaxed">
            {meta?.subjectDescription || 'Himalayan mountain view'}
          </p>
        </div>

        {/* Soft bottom scrim for contrast if needed */}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/25 to-transparent pointer-events-none" />
      </div>

      {/* Optional Top-Left Tag (white pill, 12px, 600 weight) */}
      {badge && (
        <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-pill bg-white/95 text-text text-xs font-semibold shadow-sh-1 pointer-events-none backdrop-blur-sm">
          {badge}
        </span>
      )}

      {/* Navigation Arrow Buttons: Appear on hover on desktop */}
      {totalImages > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous photo"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-white/90 text-text shadow-sh-1 flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-fast hover:scale-105 hover:bg-white"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next photo"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-white/90 text-text shadow-sh-1 flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-fast hover:scale-105 hover:bg-white"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </>
      )}

      {/* Dot Indicators (Max 5) */}
      {totalImages > 1 && (
        <div className="absolute bottom-2.5 inset-x-0 z-20 flex items-center justify-center gap-1.5 pointer-events-none">
          {imageSlotIds.slice(0, 5).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={e => handleDotClick(e, idx)}
              aria-label={`Go to photo ${idx + 1}`}
              className={`w-1.5 h-1.5 rounded-full pointer-events-auto transition-all ${
                currentIndex === idx
                  ? 'bg-white scale-125'
                  : 'bg-white/60 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
