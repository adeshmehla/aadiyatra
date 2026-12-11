import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ShieldCheck,
  Camera,
  PhoneCall,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { PARTNER_REPLY_WINDOW } from '../config/partners';
import { SITE_CONFIG } from '../config/site';
import { usePageSeo } from '../lib/seo';

const DESTINATIONS = [
  'manali',
  'shimla',
  'dharamshala',
  'dalhousie',
  'kasol',
  'spiti',
  'mussoorie',
  'nainital',
  'haridwar',
  'rishikesh',
];

const FIVE_STEPS = [
  {
    step: '1',
    title: 'Submit application',
    desc: `Share basic property and contact details below. No login required.`,
  },
  {
    step: '2',
    title: 'Verification call',
    desc: `Our operations team reaches out ${PARTNER_REPLY_WINDOW} to confirm property availability and working terms.`,
  },
  {
    step: '3',
    title: 'Receive invite link',
    desc: `We email you a private partner portal link so you can set your password securely.`,
  },
  {
    step: '4',
    title: '5-step property setup',
    desc: `Add details, confidential rates, 6+ room photos, and contact documents on your dashboard.`,
  },
  {
    step: '5',
    title: 'Review & go live',
    desc: `Once approved by our team, your property appears by name on matching Rawaana packages.`,
  },
];

const FAQS = [
  {
    q: 'Do you publish my supplier tariff on the website?',
    a: 'No. Your confidential rates stay inside our private database. Visitors only see final combined package pricing.',
  },
  {
    q: 'When do I get the customer’s phone number or contact?',
    a: 'Guest contact details are withheld during initial quote enquiries and shared only once a booking is confirmed.',
  },
  {
    q: 'Is there any upfront registration charge?',
    a: 'No upfront listing fee is charged to apply. Commercial settlement terms are agreed directly during our verification call.',
  },
  {
    q: 'Already invited as a Rawaana partner?',
    a: 'Go straight to the Partner Dashboard to sign in and complete your 5-step checklist.',
  },
];

export const PartnersPage: React.FC = () => {
  usePageSeo({
    title: 'List Your Hotel With Rawaana | Partner Onboarding',
    description:
      'Apply to partner your Himachal Pradesh or Uttarakhand hotel, homestay, or resort with Rawaana private holiday packages. Direct partner application with private supplier tariffs.',
    canonicalPath: '/partners',
  });

  const [hotelName, setHotelName] = useState('');
  const [destination, setDestination] = useState('manali');
  const [customDestination, setCustomDestination] = useState('');
  const [area, setArea] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{
    hotelName: string;
    message: string;
    replyWindow: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const digits = phone.replace(/\D/g, '');
    const normalizedTen =
      digits.length === 12 && digits.startsWith('91')
        ? digits.slice(2)
        : digits.length === 11 && digits.startsWith('0')
        ? digits.slice(1)
        : digits;

    if (!/^[6-9]\d{9}$/.test(normalizedTen)) {
      setError('Please enter a valid 10-digit Indian mobile number (starting with 6–9).');
      return;
    }

    const finalDest =
      destination === 'other' ? customDestination.trim().toLowerCase() : destination;

    if (!finalDest) {
      setError('Please enter your destination city or town.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/partners/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotelName,
          destination: finalDest,
          area,
          contactName,
          phone,
          email,
          message,
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not submit your application. Please try again.');
        return;
      }

      setSubmitted({
        hotelName,
        message: data.message || `Application received. Our team will respond ${PARTNER_REPLY_WINDOW}.`,
        replyWindow: data.replyWindow || PARTNER_REPLY_WINDOW,
      });
      document.getElementById('partner-apply-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {
      setError('Network error submitting your application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-bg text-text">
      <Header />

      <main id="main" className="flex-1 w-full">
        {/* Hero Intro */}
        <section className="section border-b border-line-soft bg-surface/60">
          <div className="container-page max-w-5xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-accent-soft text-accent text-xs font-bold uppercase tracking-wider">
                <Building2 className="w-3.5 h-3.5" />
                <span>Hotel Partner Program</span>
              </span>
              <Link
                to="/partner"
                className="text-sm font-semibold text-accent hover:underline inline-flex items-center gap-1"
              >
                <span>Already invited? Open Partner Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="space-y-3 max-w-3xl">
              <h1 className="text-[clamp(2rem,3.6vw,3.2rem)] font-bold text-text tracking-tight leading-[1.1]">
                List your hotel on Rawaana tour packages.
              </h1>
              <p className="text-lg text-text-2 leading-relaxed">
                A direct partner channel connecting approved Himachal and Uttarakhand hotels, cottages, and homestays with travellers booking private cab-and-stay holidays.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#partner-apply-form"
                className="btn btn-primary"
              >
                Apply to list your property
              </a>
              <Link
                to="/partner"
                className="btn btn-secondary"
              >
                Partner sign in
              </Link>
            </div>
          </div>
        </section>

        {/* How It Works (5 Steps) */}
        <section className="section border-b border-line-soft">
          <div className="container-page max-w-5xl space-y-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-text">How onboarding works</h2>
              <p className="text-base text-text-2 mt-1">
                No self-serve publishing shortcuts — every property goes through a straightforward 5-step onboarding.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {FIVE_STEPS.map(s => (
                <div
                  key={s.step}
                  className="p-4 rounded-card border border-line-soft bg-white space-y-2 shadow-xs"
                >
                  <span className="w-8 h-8 rounded-full bg-accent text-white text-sm font-bold flex items-center justify-center">
                    {s.step}
                  </span>
                  <h3 className="text-base font-bold text-text">{s.title}</h3>
                  <p className="text-xs sm:text-sm text-text-2 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* What You Need / What You Get / Do & Don't Do */}
        <section className="section bg-surface/50 border-b border-line-soft">
          <div className="container-page max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-card border border-line-soft bg-white p-6 space-y-3 shadow-xs">
              <div className="w-10 h-10 rounded-btn bg-accent-soft text-accent flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-text">What you need to apply</h2>
              <ul className="space-y-2 text-sm text-text-2">
                <li>• Property name, destination, and exact locality</li>
                <li>• Owner or reservations manager contact details</li>
                <li>• 6 or more clear room &amp; exterior photos (uploaded after invite)</li>
                <li>• Tourism registration or GST copy during verification</li>
              </ul>
            </div>

            <div className="rounded-card border border-line-soft bg-white p-6 space-y-3 shadow-xs">
              <div className="w-10 h-10 rounded-btn bg-accent-soft text-accent flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-text">What you get</h2>
              <ul className="space-y-2 text-sm text-text-2">
                <li>• Your hotel shown by name on matching destination packages</li>
                <li>• Travellers arrive with full cab &amp; itinerary planned</li>
                <li>• Confidential partner rate table handled securely on our server</li>
                <li>• Direct support with our operations desk via phone &amp; email</li>
              </ul>
            </div>

            <div className="rounded-card border border-line-soft bg-white p-6 space-y-3 shadow-xs">
              <div className="w-10 h-10 rounded-btn bg-accent-soft text-accent flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-text">What we do &amp; don&apos;t do</h2>
              <ul className="space-y-2 text-sm text-text-2">
                <li>• <strong>Done:</strong> Your rates remain strictly private from website visitors</li>
                <li>• <strong>Done:</strong> Customer details are shared only after booking confirmation</li>
                <li>• <strong>Never:</strong> We do not invent star ratings, badges, or fake reviews</li>
                <li>• <strong>Never:</strong> We do not publish unapproved listings or prices</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Apply Form */}
        <section id="partner-apply-form" className="section scroll-mt-24">
          <div className="container-page max-w-3xl space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-text">
                Apply to join Rawaana
              </h2>
              <p className="text-base text-text-2">
                No login needed here. Fill in your property details below and we will get back to you{' '}
                <strong className="text-text">{PARTNER_REPLY_WINDOW}</strong>.
              </p>
            </div>

            {submitted ? (
              <div className="rounded-card border border-accent/30 bg-white p-6 sm:p-8 shadow-sh-1 space-y-4">
                <div className="w-12 h-12 rounded-full bg-accent-soft text-accent flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-bold text-text">Application received</h3>
                <p className="text-base text-text-2 leading-relaxed">
                  {submitted.message}
                </p>
                <div className="p-4 rounded-card bg-surface border border-line-soft text-sm space-y-1.5 text-text-2">
                  <strong className="text-text block">What happens next?</strong>
                  <p>1. We sent an acknowledgement email with your summary.</p>
                  <p>2. Expect a verification call from our onboarding team <strong>{submitted.replyWindow}</strong>.</p>
                  <p>3. After confirming details, you will receive an invite email opening your 5-step Partner Dashboard.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(null);
                    setHotelName('');
                    setArea('');
                    setMessage('');
                  }}
                  className="btn btn-secondary min-h-[44px] h-[44px] px-5 text-sm"
                >
                  Submit another property
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="rounded-card border border-line bg-white p-6 sm:p-8 shadow-sh-1 space-y-5"
              >
                {error && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-input bg-notice-bg border border-notice-line flex items-start gap-2 text-sm text-danger font-medium"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Honeypot field invisible to human visitors */}
                <div aria-hidden="true" className="absolute left-[-9999px] h-0 overflow-hidden">
                  <label htmlFor="partner-company-website">Leave this blank</label>
                  <input
                    id="partner-company-website"
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={e => setWebsite(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="apply-hotel-name" className="block text-xs font-bold text-text mb-1">
                      Hotel / Property Name *
                    </label>
                    <input
                      id="apply-hotel-name"
                      type="text"
                      required
                      minLength={3}
                      value={hotelName}
                      onChange={e => setHotelName(e.target.value)}
                      placeholder="e.g. Pine View Cottage"
                      className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base"
                    />
                  </div>

                  <div>
                    <label htmlFor="apply-dest" className="block text-xs font-bold text-text mb-1">
                      Destination *
                    </label>
                    <select
                      id="apply-dest"
                      value={destination}
                      onChange={e => setDestination(e.target.value)}
                      className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base"
                    >
                      {DESTINATIONS.map(d => (
                        <option key={d} value={d}>
                          {d.charAt(0).toUpperCase() + d.slice(1)}
                        </option>
                      ))}
                      <option value="other">Other City / Town...</option>
                    </select>
                  </div>

                  {destination === 'other' ? (
                    <div>
                      <label htmlFor="apply-custom-dest" className="block text-xs font-bold text-text mb-1">
                        Destination Name *
                      </label>
                      <input
                        id="apply-custom-dest"
                        type="text"
                        required
                        value={customDestination}
                        onChange={e => setCustomDestination(e.target.value)}
                        placeholder="e.g. Bir Billing"
                        className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base"
                      />
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="apply-area" className="block text-xs font-bold text-text mb-1">
                        Locality / Area *
                      </label>
                      <input
                        id="apply-area"
                        type="text"
                        required
                        value={area}
                        onChange={e => setArea(e.target.value)}
                        placeholder="e.g. Nehru Kund, Mall Road"
                        className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base"
                      />
                    </div>
                  )}

                  {destination === 'other' && (
                    <div className="sm:col-span-2">
                      <label htmlFor="apply-area-other" className="block text-xs font-bold text-text mb-1">
                        Locality / Area *
                      </label>
                      <input
                        id="apply-area-other"
                        type="text"
                        required
                        value={area}
                        onChange={e => setArea(e.target.value)}
                        placeholder="e.g. Near Main Market"
                        className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="apply-contact-name" className="block text-xs font-bold text-text mb-1">
                      Owner / Manager Name *
                    </label>
                    <input
                      id="apply-contact-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={e => setContactName(e.target.value)}
                      placeholder="Full name"
                      className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base"
                    />
                  </div>

                  <div>
                    <label htmlFor="apply-phone" className="block text-xs font-bold text-text mb-1">
                      Indian Mobile Number *
                    </label>
                    <input
                      id="apply-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="10-digit mobile (e.g. 98XXXXXXXX)"
                      className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="apply-email" className="block text-xs font-bold text-text mb-1">
                      Email Address *
                    </label>
                    <input
                      id="apply-email"
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="apply-message" className="block text-xs font-bold text-text mb-1">
                      About your property (Optional)
                    </label>
                    <textarea
                      id="apply-message"
                      rows={3}
                      value={message}
                      onChange={e => setMessage(e.target.value)}
                      placeholder="Number of rooms, parking availability, peak months, or any questions..."
                      className="w-full p-3.5 rounded-input border border-line bg-white text-base"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary w-full disabled:opacity-60"
                >
                  {submitting ? 'Submitting Application...' : 'Submit Partner Application'}
                </button>
              </form>
            )}
          </div>
        </section>

        {/* Short FAQ */}
        <section className="section border-t border-line-soft bg-surface/40">
          <div className="container-page max-w-4xl space-y-6">
            <h2 className="text-2xl font-bold text-text">Partner FAQ</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FAQS.map(f => (
                <div key={f.q} className="p-5 rounded-card border border-line-soft bg-white space-y-1.5">
                  <h3 className="text-base font-bold text-text">{f.q}</h3>
                  <p className="text-sm text-text-2 leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-text-2 pt-2">
              <PhoneCall className="w-4 h-4 text-accent" />
              <span>
                Need help? Call{' '}
                <a href={`tel:${SITE_CONFIG.displayPhone}`} className="font-semibold text-text underline">
                  {SITE_CONFIG.displayPhone}
                </a>{' '}
                ({SITE_CONFIG.operatingHours}).
              </span>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default PartnersPage;
