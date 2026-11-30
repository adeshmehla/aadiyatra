import React from 'react';
import { Link } from 'react-router-dom';
import { PACKAGES } from '../data/packages';
import { PackageCard } from './PackageCard';

export const PopularPackages: React.FC = () => {
  // 4 popular packages on homepage
  const featuredPackages = PACKAGES.slice(0, 4);

  return (
    <section id="popular-packages" className="section">
      <div className="container-page">
        <div className="section-head flex items-baseline justify-between">
          <div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-text tracking-tight">
              Popular Himalayan journeys
            </h2>
            <p className="mt-2 text-secondary">
              Thoughtfully paced routes with verified private cabs and peaceful mountain stays.
            </p>
          </div>

          <Link
            to="/packages"
            className="hidden sm:inline-flex items-center gap-1.5 text-base font-semibold text-text hover:text-accent transition-colors"
          >
            <span>View all</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </Link>
        </div>

        {/* Card Grid: 40px rows, 24px cols */}
        <div className="card-grid">
          {featuredPackages.map((pkg, idx) => (
            <PackageCard
              key={pkg.slug}
              packageItem={pkg}
              priorityImage={idx === 0}
            />
          ))}
        </div>

        <div className="mt-10 text-center sm:hidden">
          <Link
            to="/packages"
            className="inline-flex items-center justify-center w-full min-h-[52px] h-[52px] rounded-btn border border-line text-base font-semibold text-text hover:bg-surface"
          >
            View all packages
          </Link>
        </div>
      </div>
    </section>
  );
};
