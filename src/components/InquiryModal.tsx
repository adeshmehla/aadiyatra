import React, { useState } from 'react';
import { SITE_CONFIG } from '../config/site';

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
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/packages/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageName,
          durationText,
          pickupCity,
          travelDate,
          travellersSummary,
          pricePerPerson,
          totalPartyPrice,
          selectedSummary,
          name,
          phone,
          email,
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

  const whatsappMessage = `Hi ${SITE_CONFIG.brandName}, I'm interested in booking the "${packageName}" (${durationText}).\n\n• Pickup: ${pickupCity}\n• Date: ${travelDate || 'Flexible'}\n• Travellers: ${travellersSummary}\n• Estimated Price: ₹${pricePerPerson.toLocaleString('en-IN')} / person (₹${totalPartyPrice.toLocaleString('en-IN')} total)\n• Customisations: ${selectedSummary}\n\nMy Details:\n• Name: ${name || 'Traveller'}\n• Phone: ${phone || 'Available'}\n\nPlease share the formal quote and booking steps.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-title"
    >
      <div
        className="relative w-full max-w-lg bg-white rounded-modal shadow-2xl p-6 sm:p-8 overflow-hidden animate-slide-up"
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
                Direct Booking Inquiry
              </span>
              <h2 id="inquiry-title" className="text-xl sm:text-2xl font-bold text-text mt-1">
                Lock in your dates & price
              </h2>
              <p className="text-xs text-text-2 mt-1">
                We confirm hotel availability and driver allocation before taking any deposit.
              </p>
            </div>

            {/* Quote Summary Box */}
            <div className="p-3.5 rounded-card bg-surface border border-line-soft text-xs space-y-1">
              <div className="flex justify-between font-bold text-text text-sm">
                <span>{packageName}</span>
                <span className="text-accent tabular-nums">₹{pricePerPerson.toLocaleString('en-IN')} / person</span>
              </div>
              <p className="text-text-2">{durationText} · Pickup: {pickupCity.toUpperCase()}</p>
              <p className="text-text-2">{travellersSummary} · Total: <strong className="text-text">₹{totalPartyPrice.toLocaleString('en-IN')}</strong></p>
            </div>

            {/* Inputs */}
            <div>
              <label className="block text-xs font-bold text-text mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3.5 min-h-[48px] rounded-input border border-line text-base text-text bg-white focus-visible:ring-2 focus-visible:ring-text"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text mb-1">WhatsApp / Phone Number *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 min-h-[48px] rounded-input border border-line text-base text-text bg-white focus-visible:ring-2 focus-visible:ring-text"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text mb-1">Email Address (Optional)</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="rahul@example.com"
                className="w-full px-3.5 min-h-[48px] rounded-input border border-line text-base text-text bg-white focus-visible:ring-2 focus-visible:ring-text"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text mb-1">Special Preferences / Questions</label>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={e => setSpecialRequests(e.target.value)}
                placeholder="e.g. traveling with elderly parents, need ground floor room"
                className="w-full px-3.5 py-2.5 rounded-input border border-line text-sm text-text bg-white focus-visible:ring-2 focus-visible:ring-text resize-none"
              />
            </div>

            {/* Submit & WhatsApp */}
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
                {submitting ? 'Saving & Sending...' : 'Send Booking Request'}
              </button>

              <a
                href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] h-[48px] rounded-btn border border-line-soft text-text hover:bg-surface text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Or Chat with Trip Planner on WhatsApp</span>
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
              Thank you, <strong className="text-text">{name}</strong>. Our senior Himalayan operations planner will check live room availability and reach out to you at <strong className="text-text">{phone}</strong> within 30 minutes.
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
