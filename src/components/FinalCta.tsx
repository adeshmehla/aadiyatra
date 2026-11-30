import React from 'react';
import { ImageSlot } from './ImageSlot';

export const FinalCta: React.FC = () => {
  const scrollToSearch = () => {
    const searchEl = document.getElementById('search-panel');
    if (searchEl) {
      searchEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const firstInput = searchEl.querySelector<HTMLElement>('button, input');
      setTimeout(() => firstInput?.focus(), 400);
    }
  };

  return (
    <section className="relative w-full h-[380px] sm:h-[440px] flex items-center justify-center overflow-hidden">
      {/* Background Destination Photo Slot */}
      <div className="absolute inset-0 z-0">
        <ImageSlot
          slotId="cta"
          className="w-full h-full"
        />
        <div className="absolute inset-0 bg-black/45 z-10" />
      </div>

      {/* Content */}
      <div className="relative z-20 container-page text-center">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold text-white tracking-tight leading-tight drop-shadow-sm">
          Let's plan your next escape.
        </h2>
        <p className="mt-3 text-base sm:text-lg text-white/90 max-w-lg mx-auto leading-relaxed">
          Private cabs, vetted Himalayan stays, and local support on the ground.
        </p>
        <div className="mt-8">
          <button
            onClick={scrollToSearch}
            className="inline-flex items-center justify-center px-8 min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-semibold hover:bg-accent-hover transition-colors duration-fast shadow-sh-2 cursor-pointer focus-visible:ring-2 focus-visible:ring-white"
          >
            Explore holidays
          </button>
        </div>
      </div>
    </section>
  );
};
