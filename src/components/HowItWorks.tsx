import React from 'react';

const STEPS = [
  {
    num: '01',
    title: 'Explore your package.',
    description: 'Filter curated routes by your favorite valley, departure city and travel group size.',
  },
  {
    num: '02',
    title: 'Choose your stay and travel preferences.',
    description: 'Select your preferred hotel category, room types and private vehicle specifications.',
  },
  {
    num: '03',
    title: 'Get your confirmed trip quotation.',
    description: 'Receive an honest itemized plan on WhatsApp with transparent supplier-backed pricing.',
  },
];

export const HowItWorks: React.FC = () => {
  return (
    <section id="how-it-works" className="section">
      <div className="container-page">
        <div className="section-head text-center max-w-xl mx-auto">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-text tracking-tight">
            How it works
          </h2>
          <p className="mt-2 text-secondary">
            From first thought to high-altitude mountain pass in three straightforward steps.
          </p>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-10">
          {/* Desktop Connector Line */}
          <div
            className="hidden md:block absolute top-7 left-[15%] right-[15%] h-[1px] bg-line-soft z-0"
            aria-hidden="true"
          />

          {STEPS.map((step, idx) => (
            <div key={idx} className="relative z-10 flex flex-col items-center text-center">
              {/* Step Number Circle */}
              <div className="w-14 h-14 rounded-full bg-white border-2 border-accent text-accent font-bold text-base flex items-center justify-center mb-5 shadow-sh-1">
                {step.num}
              </div>

              <h3 className="text-lg font-semibold text-text mb-2">
                {step.title}
              </h3>

              <p className="text-secondary max-w-xs leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
