import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, ExternalLink, Menu, X } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';

export interface ConsoleNavItem {
  id: string;
  label: string;
  badge?: string | number;
  icon?: React.ReactNode;
}

interface ConsoleShellProps {
  title: string;
  subtitle?: string;
  roleLabel: string;
  userEmail: string;
  navItems: ConsoleNavItem[];
  activeNavId: string;
  onSelectNav: (id: string) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

/**
 * Dedicated application shell for Admin & Hotel Partner consoles.
 * Never renders the public marketing Header, Footer, WhatsApp link, or AI Chatbot.
 */
export const ConsoleShell: React.FC<ConsoleShellProps> = ({
  title,
  subtitle,
  roleLabel,
  userEmail,
  navItems,
  activeNavId,
  onSelectNav,
  onSignOut,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen w-full bg-surface text-text flex flex-col lg:flex-row">
      {/* Desktop Sidebar (>= 1024px) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-white border-r border-line-soft justify-between">
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="space-y-1.5">
            <Link to="/" className="inline-flex items-center gap-2 text-text font-bold text-lg">
              <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 text-accent">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
                </svg>
              </span>
              <span className="font-extrabold tracking-tight">{SITE_CONFIG.brandName}</span>
            </Link>
            <div className="pt-1 flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-pill bg-accent text-white text-xs font-bold">
                {roleLabel}
              </span>
            </div>
          </div>

          <nav aria-label={`${title} navigation`} className="space-y-1">
            {navItems.map(item => {
              const active = item.id === activeNavId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-btn text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-accent text-white shadow-xs'
                      : 'text-text-2 hover:bg-surface hover:text-text'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && Number(item.badge) > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-pill text-xs font-bold tabular-nums shrink-0 ${
                        active ? 'bg-white/20 text-white' : 'bg-notice-bg text-[#5B4710] border border-notice-line'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-line-soft space-y-2.5 bg-surface/40">
          <div className="text-xs">
            <span className="text-text-3 block">Signed in as</span>
            <strong className="text-text font-semibold truncate block">{userEmail}</strong>
          </div>
          <div className="flex flex-col gap-1.5">
            <Link
              to="/"
              className="min-h-[40px] px-3 rounded-btn border border-line bg-white hover:border-text text-xs font-semibold inline-flex items-center justify-between text-text"
            >
              <span>Public Website</span>
              <ExternalLink className="w-3.5 h-3.5 text-text-3" />
            </Link>
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[40px] px-3 rounded-btn border border-line bg-white hover:border-danger text-xs font-semibold text-danger inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar & Tabs (< 1024px) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-line-soft">
        <div className="px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link to="/" className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 text-accent shrink-0" aria-label="Home">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
              </svg>
            </Link>
            <div className="min-w-0">
              <strong className="text-sm font-bold text-text block truncate">{title}</strong>
              <span className="text-xs text-text-2 block truncate">{userEmail}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-btn border border-line bg-surface text-text cursor-pointer"
            aria-label="Toggle workspace menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Horizontal Tab Strip on Mobile */}
        <div className="px-3 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map(item => {
            const active = item.id === activeNavId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`min-h-[40px] px-3.5 rounded-pill text-xs font-semibold shrink-0 flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface text-text-2 border-line-soft'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && Number(item.badge) > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-pill text-[11px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-white text-[#5B4710]'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {mobileMenuOpen && (
          <div className="px-4 py-3 border-t border-line-soft bg-surface flex items-center justify-between gap-2">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[40px] px-3 rounded-btn border border-line bg-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <span>Public Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSignOut();
              }}
              className="min-h-[40px] px-3 rounded-btn border border-danger bg-white text-danger text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </header>

      {/* Workspace Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="hidden lg:flex items-center justify-between gap-4 px-8 py-5 bg-white border-b border-line-soft">
          <div>
            <h1 className="text-2xl font-bold text-text leading-tight">{title}</h1>
            {subtitle && <p className="text-sm text-text-2 mt-0.5">{subtitle}</p>}
          </div>
          <span className="px-3 py-1 rounded-pill bg-accent-soft text-accent text-xs font-bold">
            {roleLabel} Workspace
          </span>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};
