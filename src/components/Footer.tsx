import React from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
      <footer id="footer-contact" className="bg-white border-t border-line-soft section text-text">
        <div className="container-page">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            
            {/* Column 1: Logo & Mission */}
            <div className="md:col-span-1">
              <Link to="/" className="flex items-center gap-2 text-text font-bold text-lg mb-3">
                <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent/10 text-accent">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m8 3 4 8 5-5 5 15H2L8 3z"/>
                  </svg>
                </span>
                <span className="font-extrabold">{SITE_CONFIG.brandName}</span>
              </Link>
              <p className="text-sm text-secondary leading-relaxed mb-4">
                {SITE_CONFIG.description}
              </p>
              <address className="not-italic text-sm text-secondary space-y-1.5">
                <p>Location: <span className="text-text font-medium">{SITE_CONFIG.cityRegion}</span></p>
                <p>Phone / WhatsApp: <a href={`tel:${SITE_CONFIG.displayPhone.replace(/\s+/g, '')}`} className="hover:text-text font-medium">{SITE_CONFIG.displayPhone}</a></p>
                <p>Email: <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="hover:text-text font-medium">{SITE_CONFIG.supportEmail}</a></p>
                <p>Hours: {SITE_CONFIG.operatingHours}</p>
              </address>
            </div>

            {/* Column 2: Regions */}
            <div>
              <h3 className="text-sm font-bold text-text uppercase tracking-wider mb-4">
                Destinations
              </h3>
              <ul className="space-y-2.5 text-sm text-secondary">
                <li><Link to="/packages?region=himachal" className="hover:text-text transition-colors">Himachal packages</Link></li>
                <li><Link to="/packages?region=himachal&dest=shimla,manali" className="hover:text-text transition-colors">Shimla & Manali</Link></li>
                <li><Link to="/packages?region=himachal&dest=spiti" className="hover:text-text transition-colors">Spiti Valley Expedition</Link></li>
                <li><Link to="/packages?region=uttarakhand" className="hover:text-text transition-colors">Uttarakhand packages</Link></li>
                <li><Link to="/packages?region=uttarakhand&dest=kedarnath-badrinath" className="hover:text-text transition-colors">Kedarnath & Badrinath (Do Dham)</Link></li>
              </ul>
            </div>

            {/* Column 3: Company & Policies */}
            <div>
              <h3 className="text-sm font-bold text-text uppercase tracking-wider mb-4">
                Company & Policies
              </h3>
              <ul className="space-y-2.5 text-sm text-secondary">
                <li><Link to="/cabs" className="hover:text-text transition-colors font-medium text-text">Private Outstation Cab Booking</Link></li>
                <li><Link to="/my-bookings" className="hover:text-text transition-colors">Track Cab Bookings</Link></li>
                <li><Link to="/packages" className="hover:text-text transition-colors">All Tour Packages</Link></li>
                <li><Link to="/about" className="hover:text-text transition-colors">About Rawaana</Link></li>
                <li><Link to="/contact" className="hover:text-text transition-colors">Contact &amp; Support</Link></li>
                <li><Link to="/privacy" className="hover:text-text transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-text transition-colors">Terms &amp; Conditions</Link></li>
                <li><a href="/#faq" className="hover:text-text transition-colors">FAQs & Support</a></li>
              </ul>
              <div className="mt-4">
                <Link
                  to="/partners"
                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-btn border border-accent bg-accent-soft text-accent hover:bg-accent hover:text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  List your hotel
                </Link>
              </div>
            </div>

            {/* Column 4: Social & Verification */}
            <div>
              <h3 className="text-sm font-bold text-text uppercase tracking-wider mb-4">
                Connect
              </h3>
              <ul className="space-y-2.5 text-sm text-secondary mb-4">
                <li>
                  <a
                    href={SITE_CONFIG.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-text transition-colors flex items-center gap-2"
                  >
                    <span>Instagram</span>
                  </a>
                </li>
                <li>
                  <a
                    href={SITE_CONFIG.socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-text transition-colors flex items-center gap-2"
                  >
                    <span>Facebook</span>
                  </a>
                </li>
                <li>
                  <a
                    href={SITE_CONFIG.socialLinks.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-text transition-colors flex items-center gap-2"
                  >
                    <span>YouTube</span>
                  </a>
                </li>
              </ul>
              <div className="p-3.5 bg-surface rounded-card border border-line-soft text-xs text-text-2 leading-relaxed">
                Coordinating private trips with local transport operators across Himachal Pradesh &amp; Uttarakhand.
              </div>
            </div>

          </div>

          {/* Bottom Line */}
          <div className="pt-8 border-t border-line-soft flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-secondary">
            <p>
              © {currentYear} {SITE_CONFIG.brandName}. All rights reserved.
            </p>
            <p className="text-center sm:text-right">
              {SITE_CONFIG.pricingDisclaimer}
            </p>
          </div>

        </div>
      </footer>
  );
};
