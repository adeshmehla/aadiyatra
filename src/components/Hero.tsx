import React from 'react';
import { ImageSlot } from './ImageSlot';

export const Hero: React.FC = () => {
  return (
    <section className="relative w-full h-[68svh] sm:h-[72vh] lg:h-[78vh] min-h-[460px] flex items-center justify-center overflow-hidden">
      {/* Background Image Slot with Deep Green Fallback */}
      <div className="absolute inset-0 z-0">
        <ImageSlot
          slotId="hero"
          className="w-full h-full"
          priority={true}
        />
        {/* Subtle Dark Gradient Overlay for WCAG AA Text Contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/35 to-black/20 z-10" />
      </div>

      {/* Hero Typography — No other buttons or distracting badges */}
      <div className="relative z-20 container-page text-center pb-20 sm:pb-28">
        <h1 className="text-[clamp(2.25rem,1.4rem+3.6vw,4rem)] font-bold text-white tracking-[-0.03em] leading-[1.08] max-w-4xl mx-auto drop-shadow-sm">
          Your next Himalayan escape starts here.
        </h1>
        <p className="mt-4 sm:mt-6 text-base sm:text-lg text-white/90 font-normal max-w-2xl mx-auto leading-relaxed drop-shadow-sm">
          Beautifully planned holidays. Trusted local stays. Journeys made simple.
        </p>
      </div>
    </section>
  );
};
