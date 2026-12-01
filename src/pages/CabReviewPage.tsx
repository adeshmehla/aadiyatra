import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
  Clock,
  FileCheck2,
} from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { CabRouteMap } from '../components/cabs/CabRouteMap';
import { useAuth } from '../context/AuthContext';
import {
  CabBookingDraft,
  CustomerBookingRecord,
  ServerCabEstimate,
  clearCabDraft,
  loadCabDraft,
  saveCabDraft,
} from '../features/cabs/types';

export const CabReviewPage: React.FC = () => {
  const { user, isAuthReady, authHeaders } = useAuth();
  const navigate = useNavigate();

  const [draft, setDraft] = useState<CabBookingDraft>(() => loadCabDraft(4));
  const [estimate, setEstimate] = useState<ServerCabEstimate | null>(null);
  const [loadingEstimate, setLoadingEstimate] = useState(true);
  const [estimateError, setEstimateError] = useState<string | null>(null);

  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [specialNotes, setSpecialNotes] = useState(draft.specialNotes || '');
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<CustomerBookingRecord | null>(null);
  const [idempotencyKey] = useState(() => `cab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    document.title = 'Review & Submit Private Cab Request | AadiYatra';
  }, []);

  // Redirect unauthenticated user to login while keeping draft intact
  useEffect(() => {
    if (isAuthReady && !user) {
      saveCabDraft(draft);
      navigate('/login?redirect=/cabs/review', { replace: true });
    }
  }, [isAuthReady, user, draft, navigate]);

  // Populate verified user details
  useEffect(() => {
    if (user) {
      setContactName(prev => prev || user.name);
      setContactPhone(prev => prev || user.phone);
      setContactEmail(prev => prev || user.email);
    }
  }, [user]);

  // Re-verify server estimate strictly from backend
  useEffect(() => {
    let active = true;
    setLoadingEstimate(true);
    fetch('/api/cabs/estimate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        journeyType: draft.journeyType,
        pickup: draft.pickup,
        destination: draft.destination,
        travelDate: draft.travelDate,
        returnDate: draft.journeyType === 'round-trip' ? draft.returnDate : undefined,
        adults: draft.adults,
        children: draft.children,
        vehicleId: draft.vehicleId,
      }),
    })
      .then(async res => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setEstimateError(data.error || 'Please verify your booking details.');
          setEstimate(null);
        } else {
          setEstimateError(null);
          setEstimate(data);
        }
      })
      .catch(() => {
        if (active) setEstimateError('Unable to reach server for final fare check.');
      })
      .finally(() => {
        if (active) setLoadingEstimate(false);
      });

    return () => {
      active = false;
    };
  }, [draft]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || createdBooking) return;
    if (!acceptedTerms) {
      setSubmitError('Please acknowledge the advance booking and cancellation terms.');
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/cabs/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({
          ...draft,
          contactName,
          contactPhone,
          contactEmail,
          specialNotes,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not submit your booking request.');
        setIsSubmitting(false);
        return;
      }

      clearCabDraft();
      setCreatedBooking(data.booking);
    } catch {
      setSubmitError('Network issue submitting request. Please retry safely.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthReady || !user) {
    return (
      <div className="min-h-screen bg-bg text-text flex items-center justify-center">
        <p className="text-base text-text-2">Checking session...</p>
      </div>
    );
  }

  // ── POST-SUBMISSION CONFIRMATION SCREEN ("REQUEST RECEIVED") ────────────────
  if (createdBooking) {
    return (
      <div className="min-h-screen flex flex-col bg-bg text-text">
        <Header />
        <main className="flex-1 section">
          <div className="container-page max-w-2xl">
            <div className="rounded-card border border-line bg-white p-6 sm:p-10 shadow-sh-2 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-6 h-6" />
                </div>
                <div>
                  <span className="inline-flex items-center px-3 py-1 rounded-pill bg-surface border border-line text-xs font-semibold text-text mb-2">
                    Status: {createdBooking.status}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-bold text-text">
                    Booking Request Received
                  </h1>
                  <p className="text-sm text-text-2 mt-1">
                    Reference ID:{' '}
                    <strong className="text-text font-bold select-all">
                      {createdBooking.referenceId}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-input bg-notice-bg border border-notice-line text-sm text-text space-y-1.5">
                <strong className="font-semibold block">Important: Verification Pending Before Confirmation</strong>
                <p>
                  Your cab is <strong>not automatically confirmed yet</strong>. Our operations team is checking local vehicle availability, highway status, and confirming your final all-inclusive fare before accepting.
                </p>
              </div>

              <div className="p-4 rounded-input bg-surface border border-line-soft space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-text-2">Journey</span>
                  <strong className="text-text text-right">
                    {createdBooking.pickup} → {createdBooking.destination} ({createdBooking.journeyType})
                  </strong>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-text-2">Travel date</span>
                  <strong className="text-text">
                    {createdBooking.travelDate} ({createdBooking.pickupTime})
                  </strong>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-text-2">Vehicle category</span>
                  <strong className="text-text">{createdBooking.vehicleCategoryName}</strong>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-text-2">Estimated quotation</span>
                  <strong className="text-accent tabular-nums">
                    {createdBooking.quotedPricing.totalFare
                      ? `₹${createdBooking.quotedPricing.totalFare.toLocaleString('en-IN')}`
                      : 'Ops verification pending'}
                  </strong>
                </div>
              </div>

              <p className="text-xs text-text-2">
                Notification logged in your booking activity feed. External WhatsApp/email alerts fire once connected to live messaging credentials.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link to={`/my-bookings/${createdBooking.id}`} className="btn btn-primary">
                  Track Booking Status
                </Link>
                <Link to="/my-bookings" className="btn btn-secondary">
                  View All My Bookings
                </Link>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // ── PRE-SUBMISSION REVIEW & CONTACT CONFIRMATION SCREEN ─────────────────────
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <Header />

      <main className="flex-1 section bg-surface/40">
        <div className="container-page max-w-5xl space-y-8">
          <div>
            <Link
              to="/cabs"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-2 hover:text-text mb-3"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Edit journey details</span>
            </Link>
            <h1 className="text-2xl sm:text-4xl font-bold text-text">
              Review your private cab request
            </h1>
            <p className="text-base text-text-2 mt-1">
              Confirm your route, contact details, and cancellation policy before sending to our operations desk.
            </p>
          </div>

          {estimateError && (
            <div className="p-5 rounded-card bg-notice-bg border border-notice-line flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-danger">{estimateError}</p>
                <Link to="/cabs" className="text-sm font-semibold text-text underline mt-2 inline-block">
                  Return to edit booking form
                </Link>
              </div>
            </div>
          )}

          {loadingEstimate ? (
            <div className="p-8 rounded-card bg-white border border-line-soft text-base text-text-2">
              Verifying server quotation & route rules...
            </div>
          ) : (
            estimate && (
              <form onSubmit={handleSubmitRequest} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column: Summary + Route Map + Traveller Details */}
                <div className="lg:col-span-7 space-y-6">
                  {/* Journey Details Card */}
                  <div className="rounded-card border border-line bg-white p-6 space-y-4 shadow-sh-1">
                    <h2 className="text-lg font-semibold text-text">Journey Summary</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-text-2 block text-xs">Pickup location</span>
                        <strong className="text-text font-semibold">{estimate.pickup}</strong>
                      </div>
                      <div>
                        <span className="text-text-2 block text-xs">Destination</span>
                        <strong className="text-text font-semibold">{estimate.destination}</strong>
                      </div>
                      <div>
                        <span className="text-text-2 block text-xs">Journey type</span>
                        <strong className="text-text font-semibold capitalize">{estimate.journeyType}</strong>
                      </div>
                      <div>
                        <span className="text-text-2 block text-xs">Travel date & pickup</span>
                        <strong className="text-text font-semibold">
                          {estimate.travelDate} · {draft.pickupTime}
                        </strong>
                      </div>
                      {estimate.returnDate && (
                        <div>
                          <span className="text-text-2 block text-xs">Return date</span>
                          <strong className="text-text font-semibold">{estimate.returnDate}</strong>
                        </div>
                      )}
                      <div>
                        <span className="text-text-2 block text-xs">Passengers</span>
                        <strong className="text-text font-semibold">
                          {estimate.adults} Adults{estimate.children > 0 ? `, ${estimate.children} Children` : ''}
                        </strong>
                      </div>
                      <div className="sm:col-span-2">
                        <span className="text-text-2 block text-xs">Vehicle preference</span>
                        <strong className="text-text font-semibold">{estimate.vehicle.categoryName}</strong>
                        <span className="text-xs text-text-2 block mt-0.5">{estimate.vehicle.exampleClassNote}</span>
                      </div>
                    </div>
                  </div>

                  {/* Route Map */}
                  <CabRouteMap
                    pickup={estimate.pickup}
                    destination={estimate.destination}
                    journeyType={estimate.journeyType}
                    estimatedDistanceKm={estimate.estimatedDistanceKm}
                    estimatedDurationText={estimate.estimatedDurationText}
                    agreedStops={estimate.defaultStops}
                    routeNote={estimate.routeNote}
                    coordinates={estimate.coordinates}
                    mode="estimate"
                  />

                  {/* Contact Details & Notes */}
                  <div className="rounded-card border border-line bg-white p-6 space-y-4 shadow-sh-1">
                    <h2 className="text-lg font-semibold text-text">Traveller Contact Details</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="rev-name" className="block text-xs font-semibold text-text mb-1.5">
                          Lead traveller name *
                        </label>
                        <input
                          id="rev-name"
                          type="text"
                          required
                          value={contactName}
                          onChange={e => setContactName(e.target.value)}
                          className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base text-text"
                        />
                      </div>
                      <div>
                        <label htmlFor="rev-phone" className="block text-xs font-semibold text-text mb-1.5">
                          Mobile number *
                        </label>
                        <input
                          id="rev-phone"
                          type="tel"
                          required
                          value={contactPhone}
                          onChange={e => setContactPhone(e.target.value)}
                          className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base text-text"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="rev-email" className="block text-xs font-semibold text-text mb-1.5">
                        Email address *
                      </label>
                      <input
                        id="rev-email"
                        type="email"
                        required
                        value={contactEmail}
                        onChange={e => setContactEmail(e.target.value)}
                        className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base text-text"
                      />
                    </div>

                    <div>
                      <label htmlFor="rev-notes" className="block text-xs font-semibold text-text mb-1.5">
                        Special travel requirements / exact pickup address (optional)
                      </label>
                      <textarea
                        id="rev-notes"
                        rows={3}
                        value={specialNotes}
                        onChange={e => {
                          setSpecialNotes(e.target.value);
                          setDraft(prev => ({ ...prev, specialNotes: e.target.value }));
                        }}
                        placeholder="e.g. Specific locality for Delhi pickup, roof carrier needed for extra luggage, travelling with senior citizen..."
                        className="w-full p-3.5 rounded-input border border-line bg-white text-base text-text"
                      />
                    </div>
                  </div>
                </div>

                {/* Right Column: Final Quotation & Terms */}
                <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-card border border-line bg-white p-6 shadow-sh-2 space-y-5">
                  <div>
                    <span className="text-xs font-semibold text-accent uppercase tracking-wider block">
                      Total All-Inclusive Quotation
                    </span>
                    <div className="mt-2">
                      {estimate.pricing ? (
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl font-bold text-text tabular-nums">
                            ₹{estimate.pricing.totalFare.toLocaleString('en-IN')}
                          </span>
                          <span className="text-sm text-accent font-medium">All-inclusive</span>
                        </div>
                      ) : (
                        <p className="text-xl font-bold text-text">Operations Quotation Upon Review</p>
                      )}
                    </div>
                  </div>

                  {estimate.pricing && (
                    <div className="p-4 rounded-input bg-surface border border-line-soft space-y-2 text-sm">
                      {estimate.pricing.breakdown.map((b, i) => (
                        <div key={i} className="flex justify-between gap-2">
                          <span className="text-text-2">{b.label}</span>
                          <span className="font-semibold text-text tabular-nums shrink-0">
                            ₹{b.amount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Applicable Cancellation & Booking Terms */}
                  <div className="p-4 rounded-input bg-surface/60 border border-line-soft space-y-2 text-xs text-text-2">
                    <strong className="text-text font-semibold block">
                      Booking & Cancellation Terms:
                    </strong>
                    <ul className="space-y-1.5">
                      <li className="flex items-start gap-2">
                        <Clock className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                        <span>
                          Submission creates a request (<strong>Request Received</strong>) — not confirmed until operations verifies supplier & final fare.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                        <span>
                          Free cancellation before confirmation. After confirmation: 100% refund 7+ days out; 50% refund 4h–7 days out; non-refundable within 4h.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                        <span>
                          If operations adjusts route/fare, no confirmation happens without your explicit approval.
                        </span>
                      </li>
                    </ul>
                  </div>

                  <label className="flex items-start gap-2.5 text-sm text-text cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={e => setAcceptedTerms(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-accent cursor-pointer"
                    />
                    <span>
                      I confirm my journey details are accurate and agree to AadiYatra’s private outstation terms and cancellation policy.
                    </span>
                  </label>

                  {submitError && (
                    <div role="alert" className="p-3 rounded-input bg-notice-bg border border-notice-line text-sm text-danger font-medium">
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting || Boolean(estimateError)}
                    className="btn btn-primary w-full disabled:opacity-50"
                  >
                    {isSubmitting ? 'Submitting booking request...' : 'Submit Booking Request'}
                  </button>
                </div>
              </form>
            )
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CabReviewPage;
