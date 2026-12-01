import React from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG, getWhatsAppLink } from '../config/site';
import { trackWhatsAppClick } from '../utils/tracking';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();
  const whatsappUrl = getWhatsAppLink('Hi AadiYatra, I would like to plan a Himalayan tour package.');

  return (
    <>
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
              <div className="text-sm text-secondary space-y-1">
                <p>Support: <a href={`tel:${SITE_CONFIG.displayPhone}`} className="hover:text-text font-medium">{SITE_CONFIG.displayPhone}</a></p>
                <p>Email: <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="hover:text-text font-medium">{SITE_CONFIG.supportEmail}</a></p>
                <p>Hours: {SITE_CONFIG.operatingHours}</p>
              </div>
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
                <li><Link to="/admin/cabs" className="hover:text-text transition-colors">Operations Console</Link></li>
                <li><Link to="/packages" className="hover:text-text transition-colors">All Tour Packages</Link></li>
                <li><a href="/#faq" className="hover:text-text transition-colors">FAQs & Support</a></li>
              </ul>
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
                Operating directly with verified local drivers in Himachal Pradesh & Uttarakhand.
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

      {/* Floating Small WhatsApp Icon Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackWhatsAppClick('floating_button')}
        aria-label="Chat with AadiYatra on WhatsApp"
        className="fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-sh-2 hover:scale-105 transition-transform duration-fast focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#25D366]"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.031 2c-5.508 0-9.985 4.477-9.985 9.985 0 1.761.459 3.477 1.332 4.989L2 22l5.161-1.354a9.927 9.927 0 0 0 4.87 1.259h.004c5.507 0 9.985-4.477 9.985-9.985C22.02 6.477 17.542 2 12.031 2zm5.82 14.129c-.244.686-1.42 1.309-1.956 1.393-.537.085-1.229.119-1.996-.129-.465-.152-1.066-.35-1.838-.684-3.238-1.405-5.361-4.686-5.523-4.903-.162-.218-1.319-1.756-1.319-3.35 0-1.593.834-2.378 1.131-2.695.298-.318.65-.397.868-.397.217 0 .434.002.624.012.204.01.474-.078.741.564.272.656.925 2.259 1.006 2.424.082.165.136.359.027.576-.109.217-.163.352-.326.543-.163.19-.344.425-.491.571-.163.163-.334.341-.144.667.19.326.845 1.392 1.815 2.256 1.248 1.112 2.301 1.456 2.627 1.62.326.163.517.136.707-.082.19-.217.815-.95 1.032-1.276.218-.326.435-.272.733-.163.299.109 1.898.895 2.224 1.058.326.163.543.245.624.381.082.136.082.788-.162 1.474z"/>
        </svg>
      </a>
    </>
  );
};
