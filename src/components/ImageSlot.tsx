import React, { useState } from 'react';
import { IMAGE_SLOTS } from '../data/images';

interface ImageSlotProps {
  slotId: string;
  className?: string;
  priority?: boolean;
}

export const ImageSlot: React.FC<ImageSlotProps> = ({ slotId, className = '', priority = false }) => {
  const meta = IMAGE_SLOTS[slotId];
  const [hasError, setHasError] = useState(false);

  if (!meta) {
    return <div className={`bg-[#245C48]/10 text-xs text-[#245C48] p-4 ${className}`}>Missing slot: {slotId}</div>;
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Real image if available */}
      {!hasError && (
        <img
          src={meta.filePath}
          alt={meta.altText}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover transition-transform duration-smooth group-hover:scale-[1.03]"
        />
      )}

      {/* Atmospheric photographic placeholder when real JPG is not yet uploaded */}
      {hasError && (
        <div
          className={`w-full h-full bg-gradient-to-br ${meta.fallbackGradient} flex flex-col justify-between p-4 sm:p-6 text-white/90 select-none transition-transform duration-smooth group-hover:scale-[1.03]`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill bg-black/30 backdrop-blur-sm text-xs font-medium tracking-wide">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
              Photo Slot: {meta.filePath}
            </span>
            <span className="text-xs text-white/60 font-mono hidden sm:inline">{meta.aspectRatio}</span>
          </div>

          <div className="max-w-md">
            <p className="text-xs text-white/80 line-clamp-2 leading-relaxed">
              {meta.subjectDescription}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
