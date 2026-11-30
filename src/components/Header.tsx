import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';
import { trackPlanTripClick } from '../utils/tracking';

interface HeaderProps {
  onSelectRegion?: (regionId: 'himachal' | 'uttarakhand') => void;
}

export const Header: React.FC<HeaderProps> = ({ onSelectRegion }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSearch = (regionId?: 'himachal' | 'uttarakhand') => {
    trackPlanTripClick('header');
    if (regionId && onSelectRegion) {
      onSelectRegion(regionId);
    }
    const searchEl = document.getElementById('search-panel');
    if (searchEl) {
      searchEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const firstInput = searchEl.querySelector<HTMLElement>('button, input');
      setTimeout(() => firstInput?.focus(), 400);
    }
    setMobileDrawerOpen(false);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setMobileDrawerOpen(false);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 h-16 w-full transition-all duration-t ${
          isScrolled
            ? 'bg-white/90 backdrop-blur-md border-b border-line-soft shadow-sh-1'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="container-page h-full flex items-center justify-between">
          
          {/* Logo (Wordmark + Small mountain mark) */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-text font-bold text-lg sm:text-xl tracking-tight group focus-visible:ring-2 focus-visible:ring-text rounded-md"
            aria-label={`${SITE_CONFIG.brandName} Home`}
          >
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 text-accent transition-colors group-hover:bg-accent/15">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m8 3 4 8 5-5 5 15H2L8 3z"/>
              </svg>
            </span>
            <span className="font-extrabold tracking-tight text-text">
              {SITE_CONFIG.brandName}
            </span>
          </Link>

          {/* Desktop Centre Navigation */}
          <nav className="hidden md:flex items-center gap-7 text-base font-medium text-text-2" aria-label="Main navigation">
            <button
              onClick={() => scrollToSearch('himachal')}
              className="hover:text-text transition-colors py-1 cursor-pointer"
            >
              Himachal
            </button>
            <button
              onClick={() => scrollToSearch('uttarakhand')}
              className="hover:text-text transition-colors py-1 cursor-pointer"
            >
              Uttarakhand
            </button>
            <button
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-text transition-colors py-1 cursor-pointer"
            >
              How it works
            </button>
          </nav>

          {/* Desktop Right Action */}
          <div className="hidden md:flex items-center gap-5">
            <button
              onClick={() => scrollToSection('footer-contact')}
              className="text-base font-medium text-text-2 hover:text-text transition-colors cursor-pointer"
            >
              Contact
            </button>

            <button
              onClick={() => scrollToSearch()}
              className="inline-flex items-center justify-center px-5 min-h-[44px] h-[44px] rounded-btn bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors shadow-sh-1 cursor-pointer"
            >
              Plan your trip
            </button>
          </div>

          {/* Mobile Menu Icon */}
          <div className="flex md:hidden items-center gap-2.5">
            <button
              onClick={() => scrollToSearch()}
              className="inline-flex items-center justify-center px-3.5 min-h-[44px] h-[44px] rounded-btn bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
            >
              Plan trip
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="p-2 -mr-2 text-text hover:text-accent rounded-lg focus-visible:ring-2 focus-visible:ring-text min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Open mobile navigation"
              aria-expanded={mobileDrawerOpen}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            </button>
          </div>

        </div>
      </header>

      {/* Clean Full-Height Mobile Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-text/40 backdrop-blur-sm animate-fade-in"
          onClick={() => setMobileDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-y-0 right-0 w-full max-w-xs bg-white p-6 shadow-sh-2 flex flex-col justify-between"
            onClick={e => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-line-soft">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent/10 text-accent">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m8 3 4 8 5-5 5 15H2L8 3z"/>
                    </svg>
                  </span>
                  <span className="font-bold text-text">{SITE_CONFIG.brandName}</span>
                </div>
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-2 rounded-lg text-text-2 hover:text-text"
                  aria-label="Close menu"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>

              <div className="py-6 flex flex-col gap-4 text-base font-semibold text-text">
                <button
                  onClick={() => scrollToSearch('himachal')}
                  className="text-left py-2 hover:text-accent transition-colors"
                >
                  Himachal Pradesh
                </button>
                <button
                  onClick={() => scrollToSearch('uttarakhand')}
                  className="text-left py-2 hover:text-accent transition-colors"
                >
                  Uttarakhand
                </button>
                <button
                  onClick={() => scrollToSection('how-it-works')}
                  className="text-left py-2 hover:text-accent transition-colors"
                >
                  How it works
                </button>
                <a
                  href="/packages"
                  className="text-left py-2 hover:text-accent transition-colors"
                >
                  Popular journeys
                </a>
                <button
                  onClick={() => scrollToSection('footer-contact')}
                  className="text-left py-2 hover:text-accent transition-colors"
                >
                  Contact & Support
                </button>
              </div>
            </div>

            <div className="pt-6 border-t border-line-soft safe-pb">
              <button
                onClick={() => scrollToSearch()}
                className="w-full py-3 rounded-pill bg-accent text-white font-semibold text-sm hover:bg-accent-hover transition-colors text-center"
              >
                Plan your trip
              </button>
              <p className="text-center text-xs text-text-3 mt-3">
                {SITE_CONFIG.operatingHours}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
