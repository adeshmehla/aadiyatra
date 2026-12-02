import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  ShieldCheck,
  AlertTriangle,
  Car,
  Bell,
} from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { CabRouteMap } from '../components/cabs/CabRouteMap';
import {
  BookingStatusBadge,
  BookingStatusTimeline,
} from '../components/cabs/BookingStatusTimeline';
import { useAuth } from '../context/AuthContext';
import { CustomerBookingRecord } from '../features/cabs/types';
import { SITE_CONFIG, getWhatsAppLink } from '../config/site';

interface NotificationLogEntry {
  id: string;
  eventType: string;
  message: string;
  createdAt: string;
}

export const BookingDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthReady, authHeaders } = useAuth();

  const [booking, setBooking] = useState<CustomerBookingRecord | null>(null);
  const [notifications, setNotifications] = useState<NotificationLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelForm, setShowCancelForm] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!id || !user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/cabs/bookings/${id}`, { headers: authHeaders(), cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load booking details.');
      } else {
        setError(null);
        setBooking(data.booking);
        setNotifications(data.notifications || []);
      }
    } catch {
      setError('Unable to reach booking server.');
    } finally {
      setLoading(false);
    }
  }, [id, user, authHeaders]);

  useEffect(() => {
    if (isAuthReady && !user) {
      navigate(`/login?redirect=/my-bookings/${id}`, { replace: true });
    }
  }, [isAuthReady, user, id, navigate]);

  useEffect(() => {
    if (user) {
      loadBooking();
    }
  }, [user, loadBooking]);

  useEffect(() => {
    if (booking) {
      document.title = `${booking.referenceId} — ${booking.pickup} to ${booking.destination} | ${SITE_CONFIG.brandName}`;
    }
  }, [booking]);

  const handleCustomerAction = async (action: 'approve_revised_quote' | 'cancel') => {
    if (!booking || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/cabs/bookings/${booking.id}/customer-action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ action, reason: cancelReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Action failed.');
      } else {
        setShowCancelForm(false);
        await loadBooking();
      }
    } catch {
      setError('Network error performing action.');
    } finally {
      setActionBusy(false);
    }
  };

  if (!isAuthReady || !user) {
    return (
      <div className="min-h-screen bg-bg text-text flex items-center justify-center">
        <p className="text-base text-text-2">Checking session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <Header />

      <main className="flex-1 section bg-surface/40">
        <div className="container-page max-w-5xl space-y-8">
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-2 hover:text-text"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to My Bookings</span>
          </Link>

          {loading ? (
            <div className="p-8 rounded-card bg-white border border-line-soft text-base text-text-2">
              Loading booking details...
            </div>
          ) : error && !booking ? (
            <div className="p-6 rounded-card bg-notice-bg border border-notice-line text-sm text-danger">
              {error}
            </div>
          ) : booking ? (
            <>
              {/* Header Banner */}
              <div className="rounded-card border border-line bg-white p-6 sm:p-8 shadow-sh-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-2">
                    <span className="text-xs font-bold text-text bg-surface px-3 py-1 rounded-input border border-line-soft">
                      {booking.referenceId}
                    </span>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-text">
                    {booking.pickup} → {booking.destination}
                  </h1>
                  <p className="text-sm text-text-2 mt-1">
                    {booking.journeyType === 'round-trip' ? 'Round trip' : 'One-way'} ·{' '}
                    {booking.travelDate} ({booking.pickupTime}) · {booking.vehicleCategoryName} ·{' '}
                    {booking.adults} Adults{booking.children > 0 ? `, ${booking.children} Children` : ''}
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <span className="text-xs text-text-2 block">Final all-inclusive quotation</span>
                  <strong className="text-3xl font-bold text-text tabular-nums">
                    {booking.quotedPricing.totalFare
                      ? `₹${booking.quotedPricing.totalFare.toLocaleString('en-IN')}`
                      : 'Pending Quote'}
                  </strong>
                  <span className="block text-xs font-semibold text-accent mt-1">
                    Payment: {booking.paymentStatus}
                  </span>
                </div>
              </div>

              {/* Revised Quotation Customer Approval Banner */}
              {booking.status === 'Awaiting Customer Approval' && booking.revisedQuotation && (
                <div className="rounded-card border-2 border-danger bg-notice-bg p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-6 h-6 text-danger shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-lg font-bold text-text">
                        Customer Approval Required: Revised All-Inclusive Fare
                      </h2>
                      <p className="text-sm text-text mt-1">
                        Operations verified your corridor and proposed a final all-inclusive quotation of{' '}
                        <strong className="text-lg tabular-nums">
                          ₹{booking.revisedQuotation.amount.toLocaleString('en-IN')}
                        </strong>
                        . Note: {booking.revisedQuotation.note}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleCustomerAction('approve_revised_quote')}
                      className="btn btn-primary"
                    >
                      Approve ₹{booking.revisedQuotation.amount.toLocaleString('en-IN')} & Confirm
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => setShowCancelForm(true)}
                      className="btn btn-secondary"
                    >
                      Decline & Cancel Request
                    </button>
                  </div>
                </div>
              )}

              {/* Lifecycle Timeline */}
              <div className="rounded-card border border-line bg-white p-6 sm:p-8 shadow-sh-1 space-y-5">
                <h2 className="text-lg font-semibold text-text">Booking Verification Lifecycle</h2>
                <BookingStatusTimeline
                  currentStatus={booking.status}
                  history={booking.statusHistory}
                  cancellationReason={booking.cancellationReason}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left 7 Cols: Map + Driver Card + Notifications */}
                <div className="lg:col-span-7 space-y-6">
                  <CabRouteMap
                    pickup={booking.pickup}
                    destination={booking.destination}
                    journeyType={booking.journeyType}
                    estimatedDistanceKm={booking.routeInfo.estimatedDistanceKm}
                    estimatedDurationText={booking.routeInfo.estimatedDurationText}
                    agreedStops={booking.agreedStops}
                    routeNote={booking.routeInfo.routeNote}
                    coordinates={booking.routeInfo.coordinates}
                    mode="confirmed"
                  />

                  {/* Driver Assignment Card (STRICT HONESTY POLICY) */}
                  <div className="rounded-card border border-line bg-white p-6 shadow-sh-1 space-y-4">
                    <div className="flex items-center gap-2.5">
                      <Car className="w-5 h-5 text-accent" />
                      <h2 className="text-lg font-semibold text-text">Driver & Vehicle Assignment</h2>
                    </div>

                    {booking.driverAssignment.assigned ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-input bg-accent-soft/40 border border-accent/20 text-sm">
                          <div>
                            <span className="text-xs text-text-2 block">Assigned Driver</span>
                            <strong className="text-text font-semibold">{booking.driverAssignment.driverName}</strong>
                          </div>
                          <div>
                            <span className="text-xs text-text-2 block">Driver Phone</span>
                            <a
                              href={`tel:${booking.driverAssignment.driverPhone}`}
                              className="text-accent font-semibold underline"
                            >
                              {booking.driverAssignment.driverPhone}
                            </a>
                          </div>
                          <div>
                            <span className="text-xs text-text-2 block">Vehicle Registration</span>
                            <strong className="text-text font-semibold uppercase">
                              {booking.driverAssignment.vehicleRegNumber}
                            </strong>
                          </div>
                          <div>
                            <span className="text-xs text-text-2 block">Vehicle Model / Category</span>
                            <strong className="text-text font-semibold">
                              {booking.driverAssignment.assignedVehicleModel}
                            </strong>
                          </div>
                        </div>
                        <p className="text-sm text-text-2">{booking.driverAssignment.notice}</p>
                      </div>
                    ) : (
                      <div className="p-4 rounded-input bg-surface border border-line-soft text-sm text-text-2">
                        {booking.driverAssignment.notice}
                      </div>
                    )}
                  </div>

                  {/* Notification Feed */}
                  {notifications.length > 0 && (
                    <div className="rounded-card border border-line bg-white p-6 shadow-sh-1 space-y-3">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-accent" />
                        <h3 className="text-base font-semibold text-text">Booking Notifications Log</h3>
                      </div>
                      <ul className="space-y-2 text-sm">
                        {notifications.map(n => (
                          <li key={n.id} className="p-3 rounded-input bg-surface border border-line-soft">
                            <p className="text-text">{n.message}</p>
                            <span className="text-xs text-text-3 block mt-1">
                              {new Date(n.createdAt).toLocaleString('en-IN')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Right 5 Cols: Pricing + Terms + Support + Cancel */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="rounded-card border border-line bg-white p-6 shadow-sh-1 space-y-4">
                    <h2 className="text-lg font-semibold text-text">Fare & Payment Summary</h2>

                    {booking.quotedPricing.breakdown?.length > 0 ? (
                      <div className="space-y-2 text-sm p-4 rounded-input bg-surface border border-line-soft">
                        {booking.quotedPricing.breakdown.map((b, i) => (
                          <div key={i} className="flex justify-between gap-2">
                            <span className="text-text-2">{b.label}</span>
                            <span className="font-semibold text-text tabular-nums shrink-0">
                              ₹{b.amount.toLocaleString('en-IN')}
                            </span>
                          </div>
                        ))}
                        <div className="pt-2 border-t border-line flex justify-between font-bold text-text">
                          <span>Total all-inclusive fare</span>
                          <span className="tabular-nums">
                            ₹{(booking.quotedPricing.totalFare || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-text-2">
                        Custom route quotation pending operations verification.
                      </p>
                    )}

                    <div className="text-xs text-text-2 space-y-1.5 pt-2 border-t border-line-soft">
                      <div className="flex items-center gap-1.5 font-semibold text-text">
                        <ShieldCheck className="w-4 h-4 text-accent" />
                        <span>Cancellation Policy</span>
                      </div>
                      <p className="leading-relaxed">{booking.cancellationTerms}</p>
                    </div>

                    {booking.specialNotes && (
                      <div className="text-xs text-text-2 pt-2 border-t border-line-soft">
                        <strong className="text-text block mb-0.5">Your Notes:</strong>
                        <p>{booking.specialNotes}</p>
                      </div>
                    )}
                  </div>

                  {/* Customer Support */}
                  <div className="rounded-card border border-line bg-white p-6 shadow-sh-1 space-y-3">
                    <h3 className="text-base font-semibold text-text">AadiYatra Operations Support</h3>
                    <p className="text-sm text-text-2">
                      Need to adjust stops or ask about verification? Contact our human support team with reference{' '}
                      <strong className="text-text">{booking.referenceId}</strong>.
                    </p>
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <a
                        href={`tel:${SITE_CONFIG.displayPhone.replace(/\s+/g, '')}`}
                        className="min-h-[44px] px-4 rounded-btn border border-line hover:border-text text-sm font-semibold text-text inline-flex items-center gap-2"
                      >
                        <Phone className="w-4 h-4 text-accent" />
                        <span>{SITE_CONFIG.displayPhone}</span>
                      </a>
                      <a
                        href={getWhatsAppLink(
                          `Hi ${SITE_CONFIG.brandName}, regarding my cab request ${booking.referenceId} (${booking.pickup} -> ${booking.destination}).`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-4 rounded-btn bg-accent text-white hover:bg-accent-hover text-sm font-semibold inline-flex items-center gap-2"
                      >
                        WhatsApp Coordinator
                      </a>
                    </div>
                  </div>

                  {/* Cancel Action if active */}
                  {!['Completed', 'Cancelled', 'Rejected'].includes(booking.status) && (
                    <div className="rounded-card border border-line bg-white p-5 space-y-3">
                      {!showCancelForm ? (
                        <button
                          type="button"
                          onClick={() => setShowCancelForm(true)}
                          className="text-sm font-semibold text-danger hover:underline cursor-pointer"
                        >
                          Cancel booking request
                        </button>
                      ) : (
                        <div className="space-y-3">
                          <label htmlFor="cancel-reason" className="block text-xs font-semibold text-text">
                            Reason for cancellation
                          </label>
                          <input
                            id="cancel-reason"
                            type="text"
                            value={cancelReason}
                            onChange={e => setCancelReason(e.target.value)}
                            placeholder="e.g. Change of travel plans"
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => handleCustomerAction('cancel')}
                              className="min-h-[44px] px-4 rounded-btn bg-danger text-white text-sm font-semibold cursor-pointer"
                            >
                              Confirm Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowCancelForm(false)}
                              className="min-h-[44px] px-4 rounded-btn border border-line text-sm font-semibold cursor-pointer"
                            >
                              Keep Booking
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default BookingDetailPage;
