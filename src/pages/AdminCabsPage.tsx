import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ShieldAlert,
  Settings,
  Save,
  Bell,
  Lock,
} from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { BookingStatusBadge } from '../components/cabs/BookingStatusTimeline';
import { useAuth } from '../context/AuthContext';
import { AdminBookingRecord, BookingStatus } from '../features/cabs/types';
import { CustomSelect } from '../components/ui/CustomSelect';

const ALL_STATUSES: BookingStatus[] = [
  'Request Received',
  'Under Verification',
  'Awaiting Customer Approval',
  'Confirmed',
  'Driver Assigned',
  'Completed',
  'Cancelled',
  'Rejected',
];

const PAYMENT_STATUSES = [
  'Pending Confirmation',
  'Booking Advance Paid',
  '50% Paid at Pickup',
  'Fully Paid',
  'Refunded',
];

export const AdminCabsPage: React.FC = () => {
  const { user, isAuthReady, authHeaders } = useAuth();

  const [bookings, setBookings] = useState<AdminBookingRecord[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [minAdvanceHours, setMinAdvanceHours] = useState<number>(4);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Editable ops form state for selected booking
  const [supplierCost, setSupplierCost] = useState<string>('0');
  const [operationalCost, setOperationalCost] = useState<string>('350');
  const [customerFinalPrice, setCustomerFinalPrice] = useState<string>('0');
  const [quoteReason, setQuoteReason] = useState<string>('');
  const [nextStatus, setNextStatus] = useState<BookingStatus>('Under Verification');
  const [paymentStatus, setPaymentStatus] = useState<string>('Pending Confirmation');
  const [driverName, setDriverName] = useState<string>('');
  const [driverPhone, setDriverPhone] = useState<string>('');
  const [vehicleRegNumber, setVehicleRegNumber] = useState<string>('');
  const [assignedVehicleModel, setAssignedVehicleModel] = useState<string>('');
  const [agreedStopsText, setAgreedStopsText] = useState<string>('');
  const [internalNotes, setInternalNotes] = useState<string>('');
  const [customerNote, setCustomerNote] = useState<string>('');
  const [cancellationReason, setCancellationReason] = useState<string>('');

  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;
  const prevEditorIdRef = useRef<string | null>(null);

  const [systemStatus, setSystemStatus] = useState<{
    storageMode: string;
    supabaseConnected: boolean;
    supabaseError?: string | null;
    gmailConfigured: boolean;
    adminAlertEmail?: string | null;
  } | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);

  useEffect(() => {
    document.title = 'Cab Operations Console | AadiYatra';
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    setLoadError(null);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (searchQuery.trim()) qs.set('search', searchQuery.trim());

      const [bkRes, cfgRes, statusRes] = await Promise.all([
        fetch(`/api/admin/cabs/bookings?${qs.toString()}`, {
          headers: authHeaders(),
          cache: 'no-store',
        }),
        fetch('/api/admin/cabs/config', {
          headers: authHeaders(),
          cache: 'no-store',
        }),
        fetch('/api/admin/cabs/status', {
          headers: authHeaders(),
          cache: 'no-store',
        }),
      ]);

      if (bkRes.ok) {
        const data = await bkRes.json();
        const list = data.bookings || [];
        setBookings(list);
        setNotifications(data.notifications || []);
        if (!selectedIdRef.current && list.length > 0) {
          setSelectedId(list[0].id);
        }
      } else {
        const errData = await bkRes.json().catch(() => ({}));
        setLoadError(errData.error || `Failed to load bookings (HTTP ${bkRes.status}).`);
      }
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        if (cfg.config?.minAdvanceHours) {
          setMinAdvanceHours(cfg.config.minAdvanceHours);
        }
      }
      if (statusRes.ok) {
        const st = await statusRes.json();
        setSystemStatus(st);
      }
    } catch {
      setLoadError('Network error loading operations data.');
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter, searchQuery, authHeaders]);

  const handleSendTestEmail = async () => {
    setSaveError(null);
    setSaveMessage(null);
    setTestingEmail(true);
    try {
      const res = await fetch('/api/admin/cabs/test-email', {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || data.reason || 'Test email failed.');
      } else {
        setSaveMessage(`Test email sent via Gmail SMTP to ${data.recipient}!`);
      }
    } catch {
      setSaveError('Network error sending test email.');
    } finally {
      setTestingEmail(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const activeBooking = bookings.find(b => b.id === selectedId) || null;

  // Populate editor fields whenever selected booking changes
  useEffect(() => {
    if (!activeBooking) return;
    setSupplierCost(String(activeBooking.internalSupplierPricing?.supplierCost ?? 0));
    setOperationalCost(String(activeBooking.internalSupplierPricing?.operationalCost ?? 350));
    setCustomerFinalPrice(String(activeBooking.quotedPricing?.totalFare ?? 0));
    setNextStatus(activeBooking.status);
    setPaymentStatus(activeBooking.paymentStatus || 'Pending Confirmation');
    setDriverName(activeBooking.driverAssignment?.driverName || '');
    setDriverPhone(activeBooking.driverAssignment?.driverPhone || '');
    setVehicleRegNumber(activeBooking.driverAssignment?.vehicleRegNumber || '');
    setAssignedVehicleModel(
      activeBooking.driverAssignment?.assignedVehicleModel || activeBooking.vehicleCategoryName
    );
    setAgreedStopsText((activeBooking.agreedStops || []).join(', '));
    setInternalNotes(activeBooking.internalNotes || '');
    setCustomerNote('');
    setQuoteReason('');
    setCancellationReason(activeBooking.cancellationReason || '');
    if (prevEditorIdRef.current !== activeBooking.id) {
      setSaveError(null);
      setSaveMessage(null);
      prevEditorIdRef.current = activeBooking.id;
    }
  }, [activeBooking]);

  const computedMargin =
    (Number(customerFinalPrice) || 0) -
    (Number(supplierCost) || 0) -
    (Number(operationalCost) || 0);

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBooking) return;
    setSaveError(null);
    setSaveMessage(null);

    try {
      const res = await fetch(`/api/admin/cabs/bookings/${activeBooking.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({
          supplierCost: Number(supplierCost) || 0,
          operationalCost: Number(operationalCost) || 0,
          customerFinalPrice: Number(customerFinalPrice) || 0,
          quoteReason,
          status: nextStatus,
          paymentStatus,
          driverAssignment: {
            driverName,
            driverPhone,
            vehicleRegNumber,
            assignedVehicleModel,
          },
          agreedStops: agreedStopsText
            .split(',')
            .map(s => s.trim())
            .filter(Boolean),
          internalNotes,
          customerNote,
          cancellationReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Update failed.');
        return;
      }
      setSaveMessage(
        `Saved ${data.booking.referenceId} (${data.booking.status}). Notification logged.`
      );
      await loadAdminData();
    } catch {
      setSaveError('Network error saving updates.');
    }
  };

  const handleSaveMinAdvanceHours = async () => {
    setSaveError(null);
    setSaveMessage(null);
    try {
      const res = await fetch('/api/admin/cabs/config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ minAdvanceHours }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Could not update setting.');
        return;
      }
      setSaveMessage(`Minimum advance booking cutoff updated to ${data.config.minAdvanceHours} hours.`);
    } catch {
      setSaveError('Failed to save configuration.');
    }
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-bg text-text flex items-center justify-center">
        <p className="text-base text-text-2">Checking staff authorization...</p>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col bg-bg text-text">
        <Header />
        <main className="flex-1 section">
          <div className="container-page max-w-lg">
            <div className="rounded-card border border-line bg-white p-8 shadow-sh-1 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-notice-bg text-danger flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-text">Operations Staff Access Required</h1>
              <p className="text-sm text-text-2">
                Only authorized AadiYatra operations staff can inspect supplier costs, calculate internal margins, approve routes, and assign drivers.
              </p>
              <Link to="/login?redirect=/admin/cabs" className="btn btn-primary">
                Sign in with Operations Account
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <Header />

      <main className="flex-1 section bg-surface/50">
        <div className="container-page space-y-8">
          {/* Header & Advance Cutoff Config */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-accent uppercase tracking-wider block">
                Protected Operations Console (Internal Only)
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold text-text mt-1">
                Private Cab Verification & Dispatch
              </h1>
              <p className="text-sm text-text-2 mt-1">
                Supplier rates and internal operational notes are strictly hidden from customer views.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  to="/admin/hotels"
                  className="inline-flex items-center px-3.5 py-2 rounded-btn border border-accent/30 bg-accent-soft text-accent text-xs font-semibold hover:bg-accent hover:text-white transition-colors"
                >
                  Open Hotel Management Console →
                </Link>
              </div>
            </div>

            <div className="p-3.5 rounded-card border border-line bg-white flex flex-wrap items-center gap-3 shadow-sh-1">
              <Settings className="w-4 h-4 text-accent" />
              <label htmlFor="min-adv-hours" className="text-xs font-semibold text-text">
                Min advance cutoff (hrs):
              </label>
              <input
                id="min-adv-hours"
                type="number"
                min={12}
                max={336}
                value={minAdvanceHours}
                onChange={e => setMinAdvanceHours(Number(e.target.value))}
                className="w-20 min-h-[38px] px-2.5 rounded-input border border-line text-sm font-semibold"
              />
              <button
                type="button"
                onClick={handleSaveMinAdvanceHours}
                className="min-h-[38px] px-3.5 rounded-btn bg-text text-white text-xs font-semibold cursor-pointer"
              >
                Update Cutoff
              </button>
            </div>
          </div>

          {/* Live Supabase Postgres & Gmail SMTP Integration Status Banner */}
          {systemStatus && (
            <div className="rounded-card border border-line bg-white p-4 flex flex-wrap items-center justify-between gap-4 shadow-sh-1">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span
                  className={`px-3 py-1.5 rounded-pill font-semibold border ${
                    systemStatus.supabaseConnected
                      ? 'bg-accent-soft text-accent border-accent/25'
                      : 'bg-notice-bg text-text border-notice-line'
                  }`}
                >
                  Database:{' '}
                  {systemStatus.supabaseConnected
                    ? 'Supabase Postgres Connected'
                    : systemStatus.supabaseError
                    ? `Supabase Error (${systemStatus.supabaseError})`
                    : 'Local JSON Fallback (Add SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY in .env)'}
                </span>

                <span
                  className={`px-3 py-1.5 rounded-pill font-semibold border ${
                    systemStatus.gmailConfigured
                      ? 'bg-accent-soft text-accent border-accent/25'
                      : 'bg-notice-bg text-text border-notice-line'
                  }`}
                >
                  Email Alerts:{' '}
                  {systemStatus.gmailConfigured
                    ? `Gmail SMTP Ready (${systemStatus.adminAlertEmail})`
                    : 'Not Configured (Add GMAIL_USER & GMAIL_APP_PASSWORD in .env)'}
                </span>
              </div>

              <button
                type="button"
                disabled={testingEmail}
                onClick={handleSendTestEmail}
                className="min-h-[38px] px-4 rounded-btn border border-line hover:border-text bg-surface text-xs font-semibold text-text cursor-pointer disabled:opacity-50"
              >
                {testingEmail ? 'Sending...' : 'Send Test Gmail Alert'}
              </button>
            </div>
          )}

          {loadError && (
            <div role="alert" className="p-4 rounded-card bg-notice-bg border border-notice-line flex items-start gap-3 text-sm text-danger">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold block">Database Error</strong>
                <span>{loadError}</span>
              </div>
            </div>
          )}

          {systemStatus && !systemStatus.supabaseConnected && (
            <div className="p-4 rounded-card bg-notice-bg border border-notice-line text-sm text-text space-y-1">
              <strong className="font-semibold block text-danger">
                Action Required for Persistent Live Data:
              </strong>
              {!systemStatus.supabaseError ? (
                <p>
                  Running on temporary local/lambda <code>/tmp</code> storage. On Vercel, each serverless container has a separate <code>/tmp</code> folder so bookings appear to fluctuate. Add <code>SUPABASE_URL</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code>, <code>GMAIL_USER</code>, and <code>GMAIL_APP_PASSWORD</code> in Vercel Project Settings → Environment Variables and redeploy.
                </p>
              ) : (
                <p>
                  Supabase connected cleanly, but Postgres returned: <strong>{systemStatus.supabaseError}</strong>. Run the SQL <code>GRANT</code> block from <code>supabase/schema.sql</code> in Supabase SQL Editor.
                </p>
              )}
            </div>
          )}

          {/* Search & Status Filters */}
          <div className="rounded-card border border-line bg-white p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-text-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search Booking ID, customer name, phone or city..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-input border border-line text-sm"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {['ALL', ...ALL_STATUSES].map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`shrink-0 min-h-[38px] px-3 rounded-pill border text-xs font-semibold cursor-pointer ${statusFilter === st
                      ? 'bg-text text-white border-text'
                      : 'bg-surface border-line-soft text-text-2 hover:text-text'
                    }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 5 Cols: Request Queue */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-base font-semibold text-text">
                  Booking Requests ({bookings.length})
                </h2>
                <button
                  type="button"
                  onClick={() => loadAdminData()}
                  className="text-xs font-semibold text-accent underline cursor-pointer"
                >
                  {loading ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>

              {bookings.length === 0 ? (
                <div className="p-6 rounded-card border border-line bg-white text-sm text-text-2">
                  No cab booking requests match this filter yet.
                </div>
              ) : (
                <div className="space-y-3 max-h-[760px] overflow-y-auto pr-1">
                  {bookings.map(b => {
                    const isSelected = b.id === activeBooking?.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedId(b.id)}
                        className={`w-full text-left rounded-card border p-4 transition-all cursor-pointer space-y-2 ${isSelected
                            ? 'border-accent bg-white ring-1 ring-accent shadow-sh-1'
                            : 'border-line-soft bg-white hover:border-text'
                          }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-text">{b.referenceId}</span>
                          <BookingStatusBadge status={b.status} />
                        </div>
                        <p className="text-base font-semibold text-text">
                          {b.pickup} → {b.destination}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-2">
                          <span>
                            {b.customerDetails.name} · {b.customerDetails.phone}
                          </span>
                          <strong className="text-text tabular-nums">
                            {b.quotedPricing.totalFare
                              ? `₹${b.quotedPricing.totalFare.toLocaleString('en-IN')}`
                              : 'Needs Quote'}
                          </strong>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Activity Notification Feed */}
              <div className="rounded-card border border-line bg-white p-5 space-y-3 mt-4">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-accent" />
                  <h3 className="text-sm font-semibold text-text">System Notifications Log</h3>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-text-2">No notification events yet.</p>
                ) : (
                  <ul className="space-y-2 max-h-56 overflow-y-auto text-xs">
                    {notifications.slice(0, 12).map((n: any) => (
                      <li key={n.id} className="p-2.5 rounded-input bg-surface border border-line-soft">
                        <span className="font-semibold text-text block">{n.eventType}</span>
                        <span className="text-text-2">{n.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Right 7 Cols: Booking Editor */}
            <div className="lg:col-span-7">
              {!activeBooking ? (
                <div className="rounded-card border border-line bg-white p-8 text-center text-sm text-text-2">
                  Select a booking request from the left queue to verify supplier availability, adjust fare, and assign a driver.
                </div>
              ) : (
                <form
                  onSubmit={handleSaveBooking}
                  className="rounded-card border border-line bg-white p-6 sm:p-8 shadow-sh-1 space-y-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-line-soft">
                    <div>
                      <span className="text-xs font-bold text-accent uppercase">
                        {activeBooking.referenceId}
                      </span>
                      <h2 className="text-xl font-bold text-text">
                        {activeBooking.pickup} → {activeBooking.destination} ({activeBooking.journeyType})
                      </h2>
                      <p className="text-sm text-text-2 mt-0.5">
                        Traveller: {activeBooking.customerDetails.name} ({activeBooking.customerDetails.phone},{' '}
                        {activeBooking.customerDetails.email})
                      </p>
                      <p className="text-sm text-text-2">
                        Date: {activeBooking.travelDate}
                        {activeBooking.returnDate ? ` → Return ${activeBooking.returnDate}` : ''} ·{' '}
                        {activeBooking.vehicleCategoryName} · {activeBooking.totalPassengers} Guests
                      </p>
                    </div>
                    <BookingStatusBadge status={activeBooking.status} />
                  </div>

                  {/* Internal Supplier Costing vs Customer Selling Price */}
                  <div className="p-4 rounded-card bg-surface border border-line-soft space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-text">
                        Supplier Cost & Customer Quotation (Private Margin Calculator)
                      </h3>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-pill ${computedMargin >= 0
                            ? 'bg-accent-soft text-accent'
                            : 'bg-notice-bg text-danger'
                          }`}
                      >
                        Margin: ₹{computedMargin.toLocaleString('en-IN')} (
                        {Number(customerFinalPrice) > 0
                          ? Math.round((computedMargin / Number(customerFinalPrice)) * 100)
                          : 0}
                        %)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-text mb-1">
                          Supplier Cost (Private ₹)
                        </label>
                        <input
                          type="number"
                          value={supplierCost}
                          onChange={e => setSupplierCost(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-input border border-line bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text mb-1">
                          Ops Cost (Private ₹)
                        </label>
                        <input
                          type="number"
                          value={operationalCost}
                          onChange={e => setOperationalCost(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-input border border-line bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text mb-1">
                          Customer Final Quote (₹)
                        </label>
                        <input
                          type="number"
                          value={customerFinalPrice}
                          onChange={e => setCustomerFinalPrice(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-input border border-accent bg-white text-sm font-bold"
                        />
                      </div>
                    </div>

                    <input
                      type="text"
                      value={quoteReason}
                      onChange={e => setQuoteReason(e.target.value)}
                      placeholder="Optional note if price changed (automatically sets Awaiting Customer Approval)"
                      className="w-full min-h-[42px] px-3 rounded-input border border-line bg-white text-xs"
                    />
                  </div>

                  {/* Lifecycle Status + Payment Status */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="ops-booking-status" className="block text-xs font-semibold text-text mb-1">
                        Booking Status
                      </label>
                      <CustomSelect
                        id="ops-booking-status"
                        value={nextStatus}
                        onChange={val => setNextStatus(val as BookingStatus)}
                        options={ALL_STATUSES.map(st => ({ value: st, label: st }))}
                      />
                    </div>

                    <div>
                      <label htmlFor="ops-payment-status" className="block text-xs font-semibold text-text mb-1">
                        Payment Status
                      </label>
                      <CustomSelect
                        id="ops-payment-status"
                        value={paymentStatus}
                        onChange={setPaymentStatus}
                        options={PAYMENT_STATUSES.map(ps => ({ value: ps, label: ps }))}
                      />
                    </div>
                  </div>

                  {/* Cancel / Reject Reason */}
                  {(nextStatus === 'Cancelled' || nextStatus === 'Rejected') && (
                    <div>
                      <label className="block text-xs font-semibold text-danger mb-1">
                        Cancellation / Rejection Reason (Required) *
                      </label>
                      <input
                        type="text"
                        required
                        value={cancellationReason}
                        onChange={e => setCancellationReason(e.target.value)}
                        placeholder="State transparent reason for customer..."
                        className="w-full min-h-[44px] px-3 rounded-input border border-danger bg-notice-bg/40 text-sm"
                      />
                    </div>
                  )}

                  {/* Driver Allocation */}
                  <div className="p-4 rounded-card border border-line-soft space-y-3">
                    <h3 className="text-sm font-bold text-text">
                      Driver & Vehicle Allocation (Shared once Driver Assigned)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={driverName}
                        onChange={e => setDriverName(e.target.value)}
                        placeholder="Driver full name"
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm"
                      />
                      <input
                        type="tel"
                        value={driverPhone}
                        onChange={e => setDriverPhone(e.target.value)}
                        placeholder="Driver phone (+91 ...)"
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm"
                      />
                      <input
                        type="text"
                        value={vehicleRegNumber}
                        onChange={e => setVehicleRegNumber(e.target.value)}
                        placeholder="Vehicle registration (e.g. HP01A4521)"
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm uppercase"
                      />
                      <input
                        type="text"
                        value={assignedVehicleModel}
                        onChange={e => setAssignedVehicleModel(e.target.value)}
                        placeholder="Assigned car model (e.g. White Innova Crysta)"
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm"
                      />
                    </div>
                  </div>

                  {/* Agreed Stops & Notes */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-text mb-1">
                        Agreed Stops (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={agreedStopsText}
                        onChange={e => setAgreedStopsText(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-text mb-1">
                        Customer-Visible Update Message
                      </label>
                      <input
                        type="text"
                        value={customerNote}
                        onChange={e => setCustomerNote(e.target.value)}
                        placeholder="e.g. Verified road access & Innova supplier availability for your dates."
                        className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-text mb-1">
                        Private Internal Operations Notes (Never shown to customer)
                      </label>
                      <textarea
                        rows={2}
                        value={internalNotes}
                        onChange={e => setInternalNotes(e.target.value)}
                        placeholder="Supplier vendor contact, commission agreement, special driver instructions..."
                        className="w-full p-3 rounded-input border border-line bg-surface/50 text-sm"
                      />
                    </div>
                  </div>

                  {saveError && (
                    <div className="p-3 rounded-input bg-notice-bg border border-notice-line flex items-center gap-2 text-sm text-danger">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>{saveError}</span>
                    </div>
                  )}

                  {saveMessage && (
                    <div className="p-3 rounded-input bg-accent-soft border border-accent/25 text-sm font-medium text-accent">
                      {saveMessage}
                    </div>
                  )}

                  <button type="submit" className="btn btn-primary w-full">
                    <Save className="w-4 h-4" />
                    <span>Save Verification & Update Booking</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AdminCabsPage;
