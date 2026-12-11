import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, ShieldCheck, Building2, TicketCheck } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { trackPlanTripClick } from '../utils/tracking';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  onSelectRegion?: (regionId: 'himachal' | 'uttarakhand') => void;
}

interface ResolvedAccount {
  displayName: string;
  initials: string;
  email: string;
  role: 'admin' | 'hotel_owner' | 'customer';
}

function getFirstNameAndInitials(nameOrEmail: string): { displayName: string; initials: string } {
  const clean = String(nameOrEmail || '').trim();
  if (!clean) return { displayName: 'Account', initials: 'A' };
  const base = clean.includes('@') ? clean.split('@')[0] : clean;
  const words = base.split(/[\s._-]+/).filter(Boolean);
  const first = words[0] || base;
  const displayName = first.charAt(0).toUpperCase() + first.slice(1);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : displayName.slice(0, 2).toUpperCase();
  return { displayName, initials };
}

export const Header: React.FC<HeaderProps> = ({ onSelectRegion }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Single unified account resolution from AuthContext (Supabase Auth + profiles.role)
  const activeAccount: ResolvedAccount | null = user
    ? {
        ...getFirstNameAndInitials(user.name || user.email),
        email: user.email,
        role: user.role,
      }
    : null;

  const isHomeRoute = location.pathname === '/';
  const isCabRoute = location.pathname.startsWith('/cabs');
  const isPackagesRoute =
    location.pathname.startsWith('/packages') ||
    location.pathname.startsWith('/package') ||
    location.pathname.startsWith('/hotels');
  const isBookingsRoute = location.pathname.startsWith('/my-bookings');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setAccountMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onEscape);
    };
  }, [accountMenuOpen]);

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

  const handleSignOutAll = async () => {
    setAccountMenuOpen(false);
    setMobileDrawerOpen(false);
    await logout().catch(() => {});
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-btn focus:bg-accent focus:text-white focus:font-semibold focus:shadow-sh-2"
      >
        Skip to content
      </a>
      <header
        className={`sticky top-0 z-40 h-16 sm:h-20 w-full transition-all duration-t ${
          isScrolled || !isHomeRoute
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

          {/* Desktop Centre Navigation */}
          <nav
            className="hidden md:flex items-center gap-4 lg:gap-6 text-sm font-medium text-text-2 whitespace-nowrap"
            aria-label="Main navigation"
          >
            <Link
              to="/"
              className={`py-1.5 transition-colors border-b-2 ${
                isHomeRoute ? 'text-text font-semibold border-accent' : 'border-transparent hover:text-text'
              }`}
            >
              Home
            </Link>
            <Link
              to="/packages"
              className={`py-1.5 transition-colors border-b-2 ${
                isPackagesRoute ? 'text-text font-semibold border-accent' : 'border-transparent hover:text-text'
              }`}
            >
              Tour Packages
            </Link>
            <Link
              to="/cabs"
              className={`py-1.5 transition-colors border-b-2 ${
                isCabRoute ? 'text-text font-semibold border-accent' : 'border-transparent hover:text-text'
              }`}
            >
              Cab Booking
            </Link>
            <Link
              to="/my-bookings"
              className={`py-1.5 transition-colors border-b-2 ${
                isBookingsRoute ? 'text-text font-semibold border-accent' : 'border-transparent hover:text-text'
              }`}
            >
              My Bookings
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="py-1.5 border-b-2 border-transparent hover:text-text transition-colors cursor-pointer"
            >
              FAQs
            </button>
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {activeAccount ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen(prev => !prev)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 px-3 min-h-[44px] rounded-pill border border-line bg-surface hover:border-text text-sm font-semibold text-text transition-colors cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-full bg-accent text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {activeAccount.initials}
                  </span>
                  <span className="max-w-[110px] truncate">{activeAccount.displayName}</span>
                  <ChevronDown className={`w-4 h-4 text-text-2 transition-transform ${accountMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-card border border-line bg-white shadow-sh-2 py-2 z-50"
                  >
                    <div className="px-4 py-2 border-b border-line-soft text-xs">
                      <span className="block font-bold text-text truncate">{activeAccount.email}</span>
                      <span className="text-text-3 uppercase tracking-wider font-semibold">
                        {activeAccount.role === 'admin'
                          ? 'Administrator'
                          : activeAccount.role === 'hotel_owner'
                          ? 'Hotel Partner'
                          : 'Traveller'}
                      </span>
                    </div>

                    {activeAccount.role === 'admin' && (
                      <Link
                        to="/admin"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-accent hover:bg-surface"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Admin console</span>
                      </Link>
                    )}

                    {activeAccount.role === 'hotel_owner' && (
                      <Link
                        to="/partner"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-accent hover:bg-surface"
                      >
                        <Building2 className="w-4 h-4" />
                        <span>Partner dashboard</span>
                      </Link>
                    )}

                    <Link
                      to="/my-bookings"
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-text hover:bg-surface"
                    >
                      <TicketCheck className="w-4 h-4 text-text-2" />
                      <span>My bookings</span>
                    </Link>

                    <div className="mt-1 pt-1 border-t border-line-soft">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOutAll}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-danger hover:bg-notice-bg cursor-pointer text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                )}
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

          {/* Mobile Controls (< 768px) */}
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
                  className={`py-2 transition-colors ${isHomeRoute ? 'text-accent' : 'hover:text-accent'}`}
                >
                  Home
                </Link>
                <Link
                  to="/packages"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-2 transition-colors ${isPackagesRoute ? 'text-accent' : 'hover:text-accent'}`}
                >
                  Tour Packages
                </Link>
                <Link
                  to="/cabs"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-2 transition-colors ${isCabRoute ? 'text-accent' : 'hover:text-accent'}`}
                >
                  Cab Booking
                </Link>
                <Link
                  to="/my-bookings"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-2 transition-colors ${isBookingsRoute ? 'text-accent' : 'hover:text-accent'}`}
                >
                  My Bookings
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToSection('faq')}
                  className="text-left py-2 hover:text-accent transition-colors"
                >
                  FAQs
                </button>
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
              {activeAccount ? (
                <div className="space-y-2 pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-sm font-bold text-text truncate block">
                        {activeAccount.displayName}
                      </span>
                      <span className="text-xs text-text-3 truncate block">{activeAccount.email}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleSignOutAll}
                      className="text-xs font-semibold text-danger underline shrink-0 cursor-pointer"
                    >
                      Sign out
                    </button>
                  </div>

                  {activeAccount.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileDrawerOpen(false)}
                      className="w-full min-h-[44px] rounded-btn border border-accent bg-accent-soft text-accent flex items-center justify-center text-sm font-semibold"
                    >
                      Admin console
                    </Link>
                  )}
                  {activeAccount.role === 'hotel_owner' && (
                    <Link
                      to="/partner"
                      onClick={() => setMobileDrawerOpen(false)}
                      className="w-full min-h-[44px] rounded-btn border border-accent bg-accent-soft text-accent flex items-center justify-center text-sm font-semibold"
                    >
                      Partner dashboard
                    </Link>
                  )}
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
