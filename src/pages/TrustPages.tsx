import React from 'react';
import { Link } from 'react-router-dom';
import { PhoneCall, Mail, MapPin, Clock, ShieldCheck, CarFront, Building2, FileText } from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { SITE_CONFIG, getWhatsAppLink } from '../config/site';
import { usePageSeo } from '../lib/seo';

const LegalShell: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <div className="min-h-screen flex flex-col bg-bg text-text">
    <Header />
    <main id="main" className="flex-1 section bg-surface/30">
      <div className="container-page max-w-4xl space-y-8">
        <div className="space-y-2 border-b border-line-soft pb-6">
          <h1 className="text-[clamp(1.85rem,3vw,2.75rem)] font-bold text-text tracking-tight leading-tight">
            {title}
          </h1>
          <p className="text-base text-text-2 leading-relaxed">{subtitle}</p>
        </div>
        <div className="space-y-6 text-base text-text leading-relaxed">{children}</div>
      </div>
    </main>
    <Footer />
  </div>
);

export const AboutPage: React.FC = () => {
  usePageSeo({
    title: 'About Rawaana | Private Himachal & Uttarakhand Travel',
    description:
      'Learn how Rawaana coordinates private outstation cabs and verified mountain stays across Himachal Pradesh and Uttarakhand from New Delhi and Chandigarh.',
    canonicalPath: '/about',
  });

  return (
    <LegalShell
      title="About Rawaana"
      subtitle="Clear, honest planning for private Himachal Pradesh & Uttarakhand road journeys."
    >
      <section className="rounded-card border border-line-soft bg-white p-6 sm:p-8 space-y-4">
        <h2 className="text-xl font-semibold text-text">Who we are</h2>
        <p className="text-text-2">
          Rawaana is a New Delhi–based Himalayan holiday and private cab planner focused on Himachal Pradesh and Uttarakhand routes departing from New Delhi, Chandigarh, and Haridwar. We coordinate private-vehicle road journeys paired with pre-discussed hotel categories or approved partner stays—never crowded seat-sharing buses or surprise doorstep toll arguments.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-card border border-line-soft bg-white p-6 space-y-2.5">
          <CarFront className="w-6 h-6 text-accent" />
          <h2 className="text-lg font-semibold text-text">100% Private Vehicles</h2>
          <p className="text-sm text-text-2">
            Every cab or Tempo Traveller is reserved solely for your family or group, with commercial mountain permits and licensed drivers.
          </p>
        </div>
        <div className="rounded-card border border-line-soft bg-white p-6 space-y-2.5">
          <Building2 className="w-6 h-6 text-accent" />
          <h2 className="text-lg font-semibold text-text">Honest Stay Clarity</h2>
          <p className="text-sm text-text-2">
            Where partner properties are live on our platform, you see exact names and photos before booking. Elsewhere, confirmed hotel names arrive in your final Itinerary PDF.
          </p>
        </div>
        <div className="rounded-card border border-line-soft bg-white p-6 space-y-2.5">
          <ShieldCheck className="w-6 h-6 text-accent" />
          <h2 className="text-lg font-semibold text-text">Upfront Cost Clarity</h2>
          <p className="text-sm text-text-2">
            Published rates clearly state included state taxes, tolls, parking, breakfast &amp; dinner, as well as exclusions like lunches, entry tickets, and optional extra KM.
          </p>
        </div>
      </section>

      <section className="rounded-card border border-line-soft bg-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text">Ready to plan your route?</h2>
          <p className="text-sm text-text-2 mt-1">
            Explore Himachal &amp; Uttarakhand packages or request a custom private cab estimate.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/packages" className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm">
            View Tour Packages
          </Link>
          <Link to="/cabs" className="btn btn-secondary min-h-[44px] h-[44px] px-5 text-sm">
            Book Private Cab
          </Link>
        </div>
      </section>
    </LegalShell>
  );
};

export const ContactPage: React.FC = () => {
  usePageSeo({
    title: 'Contact Rawaana New Delhi | Phone, WhatsApp & Support',
    description:
      'Reach Rawaana Travel support in New Delhi for custom Himachal & Uttarakhand itineraries, private cab quotations, and booking assistance.',
    canonicalPath: '/contact',
  });

  return (
    <LegalShell
      title="Contact & Traveller Support"
      subtitle="Talk directly with a Rawaana route coordinator for quotations, custom pickup cities, or booking updates."
    >
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-card border border-line-soft bg-white p-6 sm:p-7 space-y-4">
          <h2 className="text-xl font-semibold text-text">Direct Support Channels</h2>
          <div className="space-y-3 text-sm text-text-2">
            <p className="flex items-center gap-2.5">
              <PhoneCall className="w-4 h-4 text-accent shrink-0" />
              <span>
                Phone / WhatsApp:{' '}
                <a
                  href={`tel:${SITE_CONFIG.displayPhone.replace(/\s+/g, '')}`}
                  className="font-semibold text-text hover:text-accent"
                >
                  {SITE_CONFIG.displayPhone}
                </a>
              </span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-accent shrink-0" />
              <span>
                Email &amp; Grievance Desk:{' '}
                <a
                  href={`mailto:${SITE_CONFIG.supportEmail}`}
                  className="font-semibold text-text hover:text-accent"
                >
                  {SITE_CONFIG.supportEmail}
                </a>
              </span>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-accent shrink-0" />
              <span>Desk Hours: {SITE_CONFIG.operatingHours}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-accent shrink-0" />
              <span>Base Location: {SITE_CONFIG.cityRegion}</span>
            </p>
          </div>
          <div className="pt-2 flex flex-wrap gap-3">
            <a
              href={getWhatsAppLink('Hi Rawaana, I need help planning a trip.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm"
            >
              Chat on WhatsApp
            </a>
            <Link to="/partners" className="btn btn-secondary min-h-[44px] h-[44px] px-5 text-sm">
              Partner Hotel Onboarding
            </Link>
          </div>
        </div>

        <div className="rounded-card border border-line-soft bg-white p-6 sm:p-7 space-y-3">
          <h2 className="text-xl font-semibold text-text">Booking &amp; Complaint Handling</h2>
          <p className="text-sm text-text-2">
            Have an enquiry reference ID or an active trip concern? Share your booking reference by email at{' '}
            <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-accent font-medium underline">
              {SITE_CONFIG.supportEmail}
            </a>{' '}
            or call/WhatsApp{' '}
            <a href={`tel:${SITE_CONFIG.displayPhone.replace(/\s+/g, '')}`} className="text-accent font-medium underline">
              {SITE_CONFIG.displayPhone}
            </a>
            .
          </p>
          <p className="text-sm text-text-2">
            Please never transfer advance funds to any unverified personal link that does not match your booking details confirmed by our team.
          </p>
        </div>
      </section>
    </LegalShell>
  );
};

export const PrivacyPage: React.FC = () => {
  usePageSeo({
    title: 'Privacy Policy | Rawaana Travel',
    description:
      'How Rawaana collects, protects, and uses customer trip enquiry and cab booking details, and what sensitive documents we never request online.',
    canonicalPath: '/privacy',
  });

  return (
    <LegalShell
      title="Privacy Policy"
      subtitle="Effective Date: December 2026 · How Rawaana handles your booking and enquiry details."
    >
      <section className="rounded-card border border-line-soft bg-white p-6 sm:p-8 space-y-4 text-sm sm:text-base text-text-2">
        <h2 className="text-xl font-semibold text-text">1. Information We Collect</h2>
        <p>
          When you submit a cab booking request, package enquiry, or partner application on rawaana.in, we collect only the details needed to quote and coordinate your trip: your name, mobile/WhatsApp number, email address, travel dates, group count, pickup/drop locations, and any trip notes you share.
        </p>

        <h2 className="text-xl font-semibold text-text pt-2">2. What We Do Not Collect Online</h2>
        <p>
          Rawaana does <strong>not</strong> collect Aadhaar numbers, passport copies, debit/credit card numbers, CVVs, or UPI PINs on our website forms. Individual hotels may verify government photo ID at property check-in under standard local hospitality rules.
        </p>

        <h2 className="text-xl font-semibold text-text pt-2">3. How Information Is Shared &amp; Stored</h2>
        <p>
          Your booking details are stored securely using managed cloud database infrastructure (Supabase) and delivered via email notifications strictly to coordinate your itinerary. Transport operators and confirmed partner hotels receive only essential trip logistics (such as traveller name, dates, room count, and confirmed pickup details). Confidential hotel partner tariffs are never shown publicly.
        </p>

        <h2 className="text-xl font-semibold text-text pt-2">4. Access, Correction &amp; Deletion Requests</h2>
        <p>
          To update or request deletion of your enquiry or account record, email{' '}
          <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-accent font-medium underline">
            {SITE_CONFIG.supportEmail}
          </a>{' '}
          with your registered email or booking reference.
        </p>
      </section>
    </LegalShell>
  );
};

export const TermsPage: React.FC = () => {
  usePageSeo({
    title: 'Terms & Conditions | Rawaana Travel',
    description:
      'Booking terms, private vehicle policy, package inclusions/exclusions, and mountain weather notes for Rawaana trips in Himachal and Uttarakhand.',
    canonicalPath: '/terms',
  });

  return (
    <LegalShell
      title="Terms & Conditions"
      subtitle="Clear summary of private vehicle rules, quotation validity, package inclusions, and mountain travel realities."
    >
      <section className="rounded-card border border-line-soft bg-white p-6 sm:p-8 space-y-4 text-sm sm:text-base text-text-2">
        <h2 className="text-xl font-semibold text-text flex items-center gap-2">
          <FileText className="w-5 h-5 text-accent shrink-0" />
          <span>1. Private Vehicle &amp; Quotation Policy</span>
        </h2>
        <p>
          All Rawaana cab bookings and tour packages include a 100% private vehicle reserved for your own group—never shared per-seat transport. Submitting a cab request or package enquiry is not an instant confirmation until our operations team verifies vehicle availability, route permits, and shares final written confirmation.
        </p>

        <h2 className="text-xl font-semibold text-text pt-2">2. Package Pickup Cities &amp; Extra Requests</h2>
        <p>
          Published package prices reflect pickup and drop from Delhi or Chandigarh (and Haridwar for Uttarakhand itineraries where indicated). Requests starting from other cities or states reflect adjusted transport tariffs. Guests may request additional days or destinations anytime before or during travel by contacting our support desk, subject to availability and updated fare confirmation.
        </p>

        <h2 className="text-xl font-semibold text-text pt-2">3. Inclusions &amp; Direct-Pay Exclusions</h2>
        <p>
          Confirmed holiday packages include selected accommodation, daily breakfast and dinner (unless stated otherwise), private vehicle transfers listed in the itinerary, state taxes, highway tolls, sightseeing parking, and 1 water bottle per guest per day. Lunches, monastery/monument entry tickets, specialist local walking guides, extra unplanned detours/KM, and optional activities (such as Bir Billing paragliding, rafting, or snow sports) are paid directly by the guest.
        </p>

        <h2 className="text-xl font-semibold text-text pt-2">4. Weather, High-Altitude &amp; Activity Closures</h2>
        <p>
          Estimated road travel times depend on hill traffic, weather, and mountain road maintenance. High-altitude routes (including Rohtang Pass, Kunzum Pass/Spiti, and seasonal shrines) and weather-dependent activities such as Bir Billing tandem paragliding strictly follow local authority permissions and live weather clearance; closures outside Rawaana’s control cannot be guaranteed or compensated for third-party adventure operators.
        </p>

        <h2 className="text-xl font-semibold text-text pt-2">5. Cancellations &amp; Consumer Rights</h2>
        <p>
          Before confirmation, cab requests carry no charge. Post-confirmation cancellation and milestone terms are shared clearly on your booking confirmation and depend on vendor/hotel policies. Nothing in these terms limits your rights under applicable Indian consumer protection laws. For support or grievances, email{' '}
          <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-accent font-medium underline">
            {SITE_CONFIG.supportEmail}
          </a>{' '}
          or call{' '}
          <a href={`tel:${SITE_CONFIG.displayPhone.replace(/\s+/g, '')}`} className="text-accent font-medium underline">
            {SITE_CONFIG.displayPhone}
          </a>.
        </p>
      </section>
    </LegalShell>
  );
};
