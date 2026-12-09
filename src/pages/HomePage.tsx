import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from '../components/Header';
import { Hero } from '../components/Hero';
import { SearchPanel } from '../components/SearchPanel';
import { TripTypeRow } from '../components/TripTypeRow';
import { PopularPackages } from '../components/PopularPackages';
import { WhyUs } from '../components/WhyUs';
import { HowItWorks } from '../components/HowItWorks';
import { FaqSection } from '../components/FaqSection';
import { FinalCta } from '../components/FinalCta';
import { Footer } from '../components/Footer';
import { RegionId } from '../data/destinations';

export const HomePage: React.FC = () => {
  const [selectedRegion, setSelectedRegion] = useState<RegionId>('himachal');
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace(/^#/, '');
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }, [location.hash]);

  const handleSelectRegionFromNav = (regionId: RegionId) => {
    setSelectedRegion(regionId);
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      {/* A. Header (sticky, compact, 64px) */}
      <Header onSelectRegion={handleSelectRegionFromNav} />

      <main className="flex-1 w-full">
        {/* B. Hero (large atmospheric Himalayan photograph) */}
        <Hero />

        {/* C. Search panel (overlaps the bottom of the hero, pill style on desktop) */}
        <SearchPanel initialRegion={selectedRegion} />

        {/* D. Browse by trip type (thin row under the search) */}
        <TripTypeRow />

        {/* E. Popular packages (using shared borderless Airbnb-style PackageCard) */}
        <PopularPackages />

        {/* F. Why travel with us */}
        <WhyUs />

        {/* G. How it works */}
        <HowItWorks />

        {/* H. FAQ section with AadiYatra AI Advisor at top */}
        <FaqSection />

        {/* I. Final CTA */}
        <FinalCta />
      </main>

      {/* I. Footer */}
      <Footer />
    </div>
  );
};

export default HomePage;
