import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';
import { trackPlanTripClick } from '../utils/tracking';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  onSelectRegion?: (regionId: 'himachal' | 'uttarakhand') => void;
}

export const Header: React.FC<HeaderProps> = ({ onSelectRegion }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const isCabRoute = location.pathname.startsWith('/cabs');
  const isPackagesRoute =
    location.pathname === '/' ||
    location.pathname.startsWith('/packages') ||
    location.pathname.startsWith('/package');
  const isBookingsRoute = location.pathname.startsWith('/my-bookings');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handlePlanTrip = (regionId?: 'himachal' | 'uttarakhand') => {
    trackPlanTripClick('header');
    setMobileDrawerOpen(false);
    if (isCabRoute) {
      const cabForm = document.getElementById('cab-booking-form');
      if (cabForm) {
        cabForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    if (location.pathname !== '/') {
      navigate(regionId ? `/packages?region=${regionId}` : '/packages');
      return;
    }
    if (regionId && onSelectRegion) {
      onSelectRegion(regionId);
    }
    const searchEl = document.getElementById('search-panel');
    if (searchEl) {
      searchEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const firstInput = searchEl.querySelector<HTMLElement>('button, input');
      setTimeout(() => firstInput?.focus(), 400);
    }
  };

  const scrollToSection = (id: string) => {
    setMobileDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    navigate(`/#${id}`);
  };

  const firstName = user?.name?.split(' ')[0] || 'Account';

  return (
    <>
      <header
        className={`sticky top-0 z-40 h-16 sm:h-20 w-full transition-all duration-t ${
          isScrolled || location.pathname !== '/'
            ? 'bg-white/95 backdrop-blur-md border-b border-line-soft shadow-sh-1'
            : 'bg-white/80 backdrop-blur-sm border-b border-transparent'
        }`}
      >
        <div className="container-page h-full flex items-center justify-between gap-4">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-text font-bold text-lg sm:text-xl tracking-tight group focus-visible:ring-2 focus-visible:ring-text rounded-md shrink-0"
            aria-label={`${SITE_CONFIG.brandName} Home`}
          >
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 text-accent transition-colors group-hover:bg-accent/15">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
              </svg>
            </span>
            <span className="font-extrabold tracking-tight text-text">
              {SITE_CONFIG.brandName}
            </span>
          </Link>

          {/* Desktop Centre Navigation: Tour Packages vs Cab Booking + My Bookings */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-text-2" aria-label="Main navigation">
            <Link
              to="/packages"
              className={`py-1.5 transition-colors border-b-2 ${
                isPackagesRoute && !isCabRoute
                  ? 'text-text font-semibold border-accent'
                  : 'border-transparent hover:text-text'
              }`}
            >
              Tour Packages
            </Link>
            <Link
              to="/cabs"
              className={`py-1.5 transition-colors border-b-2 ${
                isCabRoute
                  ? 'text-text font-semibold border-accent'
                  : 'border-transparent hover:text-text'
              }`}
            >
              Cab Booking
            </Link>
            <Link
              to="/my-bookings"
              className={`py-1.5 transition-colors border-b-2 ${
                isBookingsRoute
                  ? 'text-text font-semibold border-accent'
                  : 'border-transparent hover:text-text'
              }`}
            >
              My Bookings
            </Link>
            {user?.role === 'admin' && (
              <>
                <Link
                  to="/admin/cabs"
                  className={`py-1.5 transition-colors border-b-2 ${
                    location.pathname.startsWith('/admin/cabs')
                      ? 'text-accent font-semibold border-accent'
                      : 'border-transparent hover:text-accent'
                  }`}
                >
                  Ops Console
                </Link>
                <Link
                  to="/admin/hotels"
                  className={`py-1.5 transition-colors border-b-2 ${
                    location.pathname.startsWith('/admin/hotels')
                      ? 'text-accent font-semibold border-accent'
                      : 'border-transparent hover:text-accent'
                  }`}
                >
                  Hotels Admin
                </Link>
              </>
            )}
            {location.pathname === '/' && (
              <button
                type="button"
                onClick={() => scrollToSection('faq')}
                className="py-1.5 border-b-2 border-transparent hover:text-text transition-colors cursor-pointer"
              >
                FAQs
              </button>
            )}
          </nav>

          {/* Desktop Right Action */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {user ? (
              <div className="flex items-center gap-2.5">
                <Link
                  to={user.role === 'admin' ? '/admin/cabs' : '/my-bookings'}
                  className="inline-flex items-center gap-2 px-3.5 min-h-[44px] rounded-pill border border-line bg-surface hover:border-text text-sm font-semibold text-text transition-colors"
                >
                  <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
                  <span>{firstName}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="px-3 min-h-[44px] text-sm font-medium text-text-2 hover:text-text cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-3.5 min-h-[44px] inline-flex items-center text-sm font-semibold text-text-2 hover:text-text transition-colors"
              >
                Sign in
              </Link>
            )}

            <button
              type="button"
              onClick={() => handlePlanTrip()}
              className="inline-flex items-center justify-center px-5 min-h-[44px] h-[44px] rounded-btn bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors shadow-sh-1 cursor-pointer"
            >
              {isCabRoute ? 'Book a Private Cab' : 'Plan your trip'}
            </button>
          </div>

          {/* Mobile Compact Controls */}
          <div className="flex md:hidden items-center gap-2">
            <Link
              to={isCabRoute ? '/packages' : '/cabs'}
              className="inline-flex items-center justify-center px-3 min-h-[40px] rounded-btn border border-line bg-surface text-xs font-semibold text-text"
            >
              {isCabRoute ? 'Packages' : 'Cab Booking'}
            </Link>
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

      {/* Mobile Navigation Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-text/40 backdrop-blur-sm animate-fade-in"
          onClick={() => setMobileDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-y-0 right-0 w-full max-w-xs bg-white p-6 shadow-sh-2 flex flex-col justify-between overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-line-soft">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent/10 text-accent">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
                    </svg>
                  </span>
                  <span className="font-bold text-text">{SITE_CONFIG.brandName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-2 rounded-lg text-text-2 hover:text-text"
                  aria-label="Close menu"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              <div className="py-6 flex flex-col gap-3 text-base font-semibold text-text">
                <Link
                  to="/"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="py-2 hover:text-accent transition-colors"
                >
                  Home
                </Link>
                <Link
                  to="/packages"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="py-2 hover:text-accent transition-colors"
                >
                  Tour Packages
                </Link>
                <Link
                  to="/cabs"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="py-2 text-accent hover:text-accent-hover transition-colors"
                >
                  Private Cab Booking
                </Link>
                <Link
                  to="/my-bookings"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="py-2 hover:text-accent transition-colors"
                >
                  My Cab Bookings
                </Link>
                {user?.role === 'admin' && (
                  <>
                    <Link
                      to="/admin/cabs"
                      onClick={() => setMobileDrawerOpen(false)}
                      className="py-2 hover:text-accent transition-colors"
                    >
                      Operations Console
                    </Link>
                    <Link
                      to="/admin/hotels"
                      onClick={() => setMobileDrawerOpen(false)}
                      className="py-2 hover:text-accent transition-colors"
                    >
                      Hotels Admin
                    </Link>
                  </>
                )}
                {location.pathname === '/' && (
                  <button
                    type="button"
                    onClick={() => scrollToSection('faq')}
                    className="text-left py-2 hover:text-accent transition-colors"
                  >
                    FAQs & AI Advisor
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => scrollToSection('footer-contact')}
                  className="text-left py-2 hover:text-accent transition-colors"
                >
                  Contact & Support
                </button>
              </div>
            </div>

            <div className="pt-6 border-t border-line-soft space-y-3 safe-pb">
              {user ? (
                <div className="flex items-center justify-between gap-2 pb-2">
                  <span className="text-sm font-semibold text-text truncate">{user.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileDrawerOpen(false);
                    }}
                    className="text-sm font-medium text-text-2 underline"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="w-full min-h-[44px] rounded-btn border border-line bg-surface flex items-center justify-center text-sm font-semibold text-text"
                >
                  Sign in / Create Account
                </Link>
              )}

              <Link
                to="/cabs"
                onClick={() => setMobileDrawerOpen(false)}
                className="w-full min-h-[48px] rounded-btn bg-accent text-white font-semibold text-sm hover:bg-accent-hover transition-colors flex items-center justify-center"
              >
                Book a Private Cab
              </Link>
              <p className="text-center text-xs text-text-3">
                {SITE_CONFIG.operatingHours}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
