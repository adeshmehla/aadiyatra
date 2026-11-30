import React, { useState } from 'react';
import { PhotoLightbox, LightboxImage } from './PhotoLightbox';

interface PackageGalleryProps {
  images: Array<{
    url: string;
    caption?: string;
    alt?: string;
  }>;
  packageName: string;
}

export const PackageGallery: React.FC<PackageGalleryProps> = ({ images, packageName }) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [initialIndex, setInitialIndex] = useState(0);
  const [mobileIndex, setMobileIndex] = useState(0);

  const openLightbox = (index = 0) => {
    setInitialIndex(index);
    setLightboxOpen(true);
  };

  // Safe fallback if images array has fewer than 5
  const displayImages = images.length > 0 ? images : [
    { url: '/images/hero-image.jpg', alt: packageName },
    { url: '/images/shimla-image.jpg', alt: packageName },
    { url: '/images/manalitown.jpg', alt: packageName },
    { url: '/images/kasol-paravati-velly.jpg', alt: packageName },
    { url: '/images/solang-vally.jpg', alt: packageName },
  ];

  // Primary image + 4 auxiliary images for Airbnb 5-slot grid
  const mainImage = displayImages[0];
  const sideImages = displayImages.slice(1, 5);

  return (
    <>
      <div className="relative w-full">
        {/* ── DESKTOP AIRBNB 5-PHOTO GRID (>= 768px) ───────────────────────── */}
        <div className="hidden md:grid grid-cols-4 grid-rows-2 gap-2 h-[420px] lg:h-[480px] rounded-card overflow-hidden">
          
          {/* Main Hero Photo (50% width = cols 1-2, rows 1-2) */}
          <div
            onClick={() => openLightbox(0)}
            className="col-span-2 row-span-2 relative group cursor-pointer overflow-hidden bg-surface"
          >
            <img
              src={mainImage.url}
              alt={mainImage.alt || packageName}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>

          {/* 4 Auxiliary Photos (2x2 grid on right) */}
          {sideImages.map((img, idx) => {
            const actualIndex = idx + 1;
            return (
              <div
                key={actualIndex}
                onClick={() => openLightbox(actualIndex)}
                className="col-span-1 row-span-1 relative group cursor-pointer overflow-hidden bg-surface"
              >
                <img
                  src={img.url}
                  alt={img.alt || `${packageName} photo ${actualIndex + 1}`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            );
          })}

          {/* Floating "Show all photos" Button */}
          <button
            type="button"
            onClick={() => openLightbox(0)}
            className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-2 px-4 py-2 rounded-btn bg-white/95 hover:bg-white text-text text-sm font-semibold shadow-sh-1 hover:shadow-sh-2 transition-all cursor-pointer backdrop-blur-sm border border-line-soft"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect width="7" height="7" x="3" y="3" rx="1" />
              <rect width="7" height="7" x="14" y="3" rx="1" />
              <rect width="7" height="7" x="14" y="14" rx="1" />
              <rect width="7" height="7" x="3" y="14" rx="1" />
            </svg>
            <span>Show all {displayImages.length} photos</span>
          </button>
        </div>

        {/* ── MOBILE SWIPEABLE CAROUSEL (< 768px) ─────────────────────────── */}
        <div className="md:hidden relative aspect-[4/3] rounded-card overflow-hidden bg-surface">
          <img
            src={displayImages[mobileIndex]?.url || mainImage.url}
            alt={displayImages[mobileIndex]?.alt || packageName}
            onClick={() => openLightbox(mobileIndex)}
            className="w-full h-full object-cover cursor-pointer"
          />

          {/* Left Arrow */}
          {displayImages.length > 1 && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setMobileIndex(prev => (prev === 0 ? displayImages.length - 1 : prev - 1));
              }}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 backdrop-blur-sm text-text flex items-center justify-center shadow-md cursor-pointer"
              aria-label="Previous image"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}

          {/* Right Arrow */}
          {displayImages.length > 1 && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setMobileIndex(prev => (prev === displayImages.length - 1 ? 0 : prev + 1));
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 backdrop-blur-sm text-text flex items-center justify-center shadow-md cursor-pointer"
              aria-label="Next image"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          )}

          {/* Mobile Badge Counter */}
          <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-pill bg-black/60 backdrop-blur-sm text-white text-xs font-semibold tracking-wider">
            {mobileIndex + 1} / {displayImages.length}
          </div>
        </div>
      </div>

      {/* Full Screen Lightbox */}
      <PhotoLightbox
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        images={displayImages as LightboxImage[]}
        initialIndex={initialIndex}
      />
    </>
  );
};
