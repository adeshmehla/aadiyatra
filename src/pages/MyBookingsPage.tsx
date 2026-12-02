import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Car, Calendar, ArrowRight, Plus } from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { BookingStatusBadge } from '../components/cabs/BookingStatusTimeline';
import { useAuth } from '../context/AuthContext';
import { CustomerBookingRecord } from '../features/cabs/types';

export const MyBookingsPage: React.FC = () => {
  const { user, isAuthReady, authHeaders } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<CustomerBookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'My Cab Bookings | AadiYatra';
  }, []);

  useEffect(() => {
    if (isAuthReady && !user) {
      navigate('/login?redirect=/my-bookings', { replace: true });
    }
  }, [isAuthReady, user, navigate]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    fetch('/api/cabs/bookings', { headers: authHeaders(), cache: 'no-store' })
      .then(async res => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || 'Could not load your bookings.');
        } else {
          setBookings(data.bookings || []);
        }
      })
      .catch(() => {
        if (active) setError('Network issue loading bookings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, authHeaders]);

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
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-text">My Cab Bookings</h1>
              <p className="text-base text-text-2 mt-1">
                Track verification status, revised quotations, and assigned driver details for your private journeys.
              </p>
            </div>
            <Link to="/cabs" className="btn btn-primary">
              <Plus className="w-4 h-4" />
              <span>New Cab Request</span>
            </Link>
          </div>

          {error && (
            <div className="p-4 rounded-card bg-notice-bg border border-notice-line text-sm text-danger">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-8 rounded-card bg-white border border-line-soft text-base text-text-2">
              Loading your booking requests...
            </div>
          ) : bookings.length === 0 ? (
            <div className="rounded-card border border-line bg-white p-10 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-surface flex items-center justify-center mx-auto text-text-2">
                <Car className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-semibold text-text">No private cab bookings yet</h2>
              <p className="text-sm text-text-2 max-w-md mx-auto">
                Plan a private outstation journey across Himachal Pradesh or Uttarakhand with transparent all-inclusive pricing.
              </p>
              <div className="pt-2">
                <Link to="/cabs" className="btn btn-primary">
                  Book a Private Cab
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map(b => (
                <div
                  key={b.id}
                  className="rounded-card border border-line bg-white p-5 sm:p-6 shadow-sh-1 flex flex-col md:flex-row md:items-center justify-between gap-5"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-bold text-text-2 bg-surface px-2.5 py-1 rounded-input border border-line-soft">
                        {b.referenceId}
                      </span>
                      <BookingStatusBadge status={b.status} />
                      {b.status === 'Awaiting Customer Approval' && (
                        <span className="text-xs font-semibold text-danger">
                          Action required: Approve updated fare
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg sm:text-xl font-semibold text-text">
                      {b.pickup} → {b.destination}
                    </h2>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-text-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-accent" />
                        {b.travelDate}
                        {b.returnDate ? ` to ${b.returnDate}` : ` (${b.journeyType})`}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Car className="w-4 h-4 text-accent" />
                        {b.vehicleCategoryName}
                      </span>
                      <span>
                        Updated{' '}
                        {new Date(b.updatedAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:flex-col md:items-end gap-3 border-t md:border-t-0 border-line-soft pt-4 md:pt-0">
                    <div className="md:text-right">
                      <span className="text-xs text-text-2 block">Quoted fare</span>
                      <strong className="text-xl font-bold text-text tabular-nums">
                        {b.quotedPricing.totalFare
                          ? `₹${b.quotedPricing.totalFare.toLocaleString('en-IN')}`
                          : 'Pending Quote'}
                      </strong>
                    </div>

                    <Link
                      to={`/my-bookings/${b.id}`}
                      className="min-h-[44px] px-4 rounded-btn border border-line hover:border-text bg-surface hover:bg-white text-sm font-semibold text-text inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>View details</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default MyBookingsPage;
