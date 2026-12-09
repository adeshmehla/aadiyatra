import React, { useState, useEffect } from 'react';
import { SITE_CONFIG } from '../config/site';
import { CustomSelect } from './ui/CustomSelect';

const INDIAN_STATES = [
  'Delhi NCR',
  'Chandigarh',
  'Haryana',
  'Punjab',
  'Himachal Pradesh',
  'Uttarakhand',
  'Uttar Pradesh',
  'Rajasthan',
  'Jammu & Kashmir',
  'Maharashtra',
  'Gujarat',
  'Other Indian State',
];

function inferDefaultLocation(pickupProp: string): { state: string; city: string } {
  const lower = (pickupProp || '').toLowerCase().trim();
  if (lower === 'delhi') return { state: 'Delhi NCR', city: 'New Delhi' };
  if (lower === 'chandigarh') return { state: 'Chandigarh', city: 'Chandigarh' };
  if (lower === 'haridwar') return { state: 'Uttarakhand', city: 'Haridwar' };
  if (lower === 'other') return { state: 'Haryana', city: '' };
  return { state: 'Delhi NCR', city: pickupProp || 'New Delhi' };
}

interface InquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  packageName: string;
  durationText: string;
  pickupCity: string;
  travelDate: string;
  travellersSummary: string;
  pricePerPerson: number;
  totalPartyPrice: number;
  selectedSummary: string;
}

export const InquiryModal: React.FC<InquiryModalProps> = ({
  isOpen,
  onClose,
  packageName,
  durationText,
  pickupCity,
  travelDate,
  travellersSummary,
  pricePerPerson,
  totalPartyPrice,
  selectedSummary,
}) => {
  const initialLoc = inferDefaultLocation(pickupCity);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [pickupState, setPickupState] = useState(initialLoc.state);
  const [customCity, setCustomCity] = useState(initialLoc.city);
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const next = inferDefaultLocation(pickupCity);
      setPickupState(next.state);
      setCustomCity(next.city);
      setSubmitError(null);
    }
  }, [isOpen, pickupCity]);

  if (!isOpen) return null;

  const trimmedCity = customCity.trim() || pickupCity || 'Delhi';
  const combinedPickup = `${trimmedCity}, ${pickupState}`;
  const isBaseHub =
    trimmedCity.toLowerCase().includes('delhi') ||
    trimmedCity.toLowerCase().includes('chandigarh');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    if (!trimmedCity) {
      setSubmitError('Please enter your pickup city.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setSubmitError('Please enter a valid email address to receive your quote & itinerary PDF.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/packages/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageName,
          durationText,
          pickupCity: combinedPickup,
          pickupState,
          dropCity: `Same as Pickup (${combinedPickup})`,
          travelDate,
          travellersSummary,
          pricePerPerson,
          totalPartyPrice,
          selectedSummary,
          name,
          phone,
          email: email.trim(),
          specialRequests,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not submit inquiry right now.');
        setSubmitting(false);
        return;
      }
      setSubmitted(true);
    } catch {
      setSubmitError('Network error submitting inquiry. Please try WhatsApp below.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage = `Hi ${SITE_CONFIG.brandName}, I'm interested in booking the "${packageName}" (${durationText}).\n\n• Pickup City & State: ${combinedPickup}\n• Ending / Drop Location: Same as Pickup (${combinedPickup})\n• Date: ${travelDate || 'Flexible'}\n• Travellers: ${travellersSummary}\n• Reference Price (Delhi/Chd base): ₹${pricePerPerson.toLocaleString('en-IN')} / person (₹${totalPartyPrice.toLocaleString('en-IN')} total)\n• Customisations: ${selectedSummary}\n\nMy Details:\n• Name: ${name || 'Traveller'}\n• Phone: ${phone || 'Available'}\n• Email: ${email || 'Available'}\n${specialRequests ? `• Extra Days / Custom Notes: ${specialRequests}\n` : ''}\nPlease share the formal quote, category stays & confirmation steps.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-title"
    >
      <div
        className="relative w-full max-w-lg bg-white rounded-modal shadow-2xl p-6 sm:p-8 overflow-y-auto max-h-[92vh] animate-slide-up my-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-surface hover:bg-line-soft flex items-center justify-center text-text-2 hover:text-text cursor-pointer"
          aria-label="Close dialog"
        >
          ✕
        </button>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <span className="text-xs font-bold text-accent uppercase tracking-wider block">
                Direct Package Inquiry &amp; Custom Quote
              </span>
              <h2 id="inquiry-title" className="text-xl sm:text-2xl font-bold text-text mt-1">
                Lock in your dates &amp; request quote
              </h2>
              <p className="text-xs text-text-2 mt-1">
                Your quote &amp; final booking confirmation Itinerary PDF (with confirmed hotel names) will be sent to your email.
              </p>
            </div>

            {/* Quote Summary Box */}
            <div className="p-3.5 rounded-card bg-surface border border-line-soft text-xs space-y-1.5">
              <div className="flex justify-between font-bold text-text text-sm gap-2">
                <span>{packageName}</span>
                <span className="text-accent tabular-nums shrink-0">₹{pricePerPerson.toLocaleString('en-IN')} / pax</span>
              </div>
              <p className="text-text-2">
                {durationText} · {travellersSummary} · Est. Total: <strong className="text-text">₹{totalPartyPrice.toLocaleString('en-IN')}</strong>
              </p>
              <p className="text-[11px] text-[#5B4710] bg-notice-bg border border-notice-line rounded-input px-2.5 py-1.5">
                <strong>Pricing Basis:</strong> Displayed rates apply to <strong>Delhi / Chandigarh</strong> pickup &amp; same-city drop.
                {!isBaseHub && ' Because you entered a different pickup city/state, the final quote will reflect updated route distance.'}
              </p>
            </div>

            {/* Pickup State & City */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="inq-pickup-state" className="block text-xs font-bold text-text mb-1">
                  Pickup State *
                </label>
                <CustomSelect
                  id="inq-pickup-state"
                  value={pickupState}
                  onChange={setPickupState}
                  options={INDIAN_STATES.map(st => ({ value: st, label: st }))}
                />
              </div>

              <div>
                <label htmlFor="inq-pickup-city" className="block text-xs font-bold text-text mb-1">
                  Pickup City / Town *
                </label>
                <input
                  id="inq-pickup-city"
                  type="text"
                  required
                  value={customCity}
                  onChange={e => setCustomCity(e.target.value)}
                  placeholder="e.g. Gurugram, Ludhiana, Delhi"
                  className="w-full px-3.5 min-h-[48px] rounded-input border border-line text-sm text-text bg-white focus-visible:ring-2 focus-visible:ring-text"
                />
              </div>
            </div>

            <div className="px-3 py-2 rounded-input bg-surface border border-line-soft text-xs text-text-2 flex items-center justify-between gap-2">
              <span>Ending / Drop Location:</span>
              <strong className="text-text text-right">Same as Pickup ({combinedPickup})</strong>
            </div>

            {/* Contact Inputs */}
            <div>
              <label htmlFor="inq-name" className="block text-xs font-bold text-text mb-1">
                Full Name *
              </label>
              <input
                id="inq-name"
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3.5 min-h-[48px] rounded-input border border-line text-base text-text bg-white focus-visible:ring-2 focus-visible:ring-text"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="inq-phone" className="block text-xs font-bold text-text mb-1">
                  WhatsApp / Phone *
                </label>
                <input
                  id="inq-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 min-h-[48px] rounded-input border border-line text-sm text-text bg-white focus-visible:ring-2 focus-visible:ring-text"
                />
              </div>

              <div>
                <label htmlFor="inq-email" className="block text-xs font-bold text-text mb-1">
                  Email Address *
                </label>
                <input
                  id="inq-email"
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 min-h-[48px] rounded-input border border-line text-sm text-text bg-white focus-visible:ring-2 focus-visible:ring-text"
                />
              </div>
            </div>
            <p className="-mt-2 text-[11px] text-text-3">
              Required so our desk can email your formal quote and your confirmed booking Itinerary PDF (with confirmed hotel names).
            </p>

            <div>
              <label htmlFor="inq-notes" className="block text-xs font-bold text-text mb-1">
                Extra Days, New Locations or Preferences
              </label>
              <textarea
                id="inq-notes"
                rows={2}
                value={specialRequests}
                onChange={e => setSpecialRequests(e.target.value)}
                placeholder="Want extra nights, a custom stop, or pickup outside Delhi/Chandigarh? Mention here or call us anytime."
                className="w-full px-3.5 py-2.5 rounded-input border border-line text-sm text-text bg-white focus-visible:ring-2 focus-visible:ring-text resize-none"
              />
            </div>

            {submitError && (
              <p role="alert" className="p-3 rounded-input bg-notice-bg border border-notice-line text-sm text-danger font-medium">
                {submitError}
              </p>
            )}

            <div className="pt-2 space-y-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-semibold hover:bg-accent-hover transition-colors shadow-sh-1 cursor-pointer flex items-center justify-center disabled:opacity-60"
              >
                {submitting ? 'Saving & Sending Email...' : 'Send Quote Request & Email Copy'}
              </button>

              <a
                href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] h-[48px] rounded-btn border border-line-soft text-text hover:bg-surface text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Or Chat / Call Planner on WhatsApp</span>
                <span className="text-accent font-bold">→</span>
              </a>
            </div>
          </form>
        ) : (
          /* Confirmation Success State */
          <div className="text-center py-6 space-y-4 animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-accent/10 text-accent mx-auto flex items-center justify-center text-2xl font-bold">
              ✓
            </div>
            <h3 className="text-2xl font-bold text-text">Inquiry Received</h3>
            <p className="text-sm text-text-2 leading-relaxed max-w-sm mx-auto">
              Thank you, <strong className="text-text">{name}</strong>. We sent a summary email to{' '}
              <strong className="text-text">{email}</strong>. Our trip coordinator will verify category stays &amp; pickup route ({combinedPickup}) and contact you on <strong className="text-text">{phone}</strong> shortly.
            </p>
            <div className="pt-4">
              <a
                href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-6 min-h-[48px] h-[48px] rounded-btn bg-accent text-white text-sm font-semibold hover:bg-accent-hover"
              >
                Open Summary on WhatsApp
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
