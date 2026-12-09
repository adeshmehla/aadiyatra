import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ShieldAlert,
  Save,
  Lock,
  LayoutGrid,
  List,
  RefreshCw,
} from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { BookingStatusBadge } from '../components/cabs/BookingStatusTimeline';
import { useAuth } from '../context/AuthContext';
import { AdminBookingRecord, BookingStatus } from '../features/cabs/types';
import { CustomSelect } from '../components/ui/CustomSelect';
import { CAB_BOARD_STAGES } from '../config/adminReadiness';

export type CabStageFilter =
  | 'ALL'
  | 'new'
  | 'quoted'
  | 'waiting'
  | 'confirmed'
  | 'driver_assigned'
  | 'completed'
  | 'cancelled';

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

interface AdminCabsPageProps {
  embeddedToken?: string | null;
  initialStageHint?: { stage: CabStageFilter; seq: number };
  onDataChanged?: () => void;
}

export const AdminCabsPage: React.FC<AdminCabsPageProps> = ({
  embeddedToken = null,
  initialStageHint,
  onDataChanged,
}) => {
  const isEmbedded = Boolean(embeddedToken);
  const { user, isAuthReady, authHeaders } = useAuth();

  const resolvedAuthHeaders = useCallback((): Record<string, string> => {
    if (embeddedToken) return { Authorization: `Bearer ${embeddedToken}` };
    return authHeaders();
  }, [embeddedToken, authHeaders]);

  const [bookings, setBookings] = useState<AdminBookingRecord[]>([]);
  const [stageFilter, setStageFilter] = useState<CabStageFilter>(initialStageHint?.stage || 'ALL');
  const [viewMode, setViewMode] = useState<'list' | 'board'>('board');
  const [searchQuery, setSearchQuery] = useState<string>('');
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

  useEffect(() => {
    if (initialStageHint?.stage) {
      setStageFilter(initialStageHint.stage);
    }
  }, [initialStageHint?.seq, initialStageHint?.stage]);

  useEffect(() => {
    document.title = 'Cab Operations Console | AadiYatra';
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!embeddedToken && (!user || user.role !== 'admin')) return;
    setLoading(true);
    setLoadError(null);
    try {
      const qs = new URLSearchParams();
      if (searchQuery.trim()) qs.set('search', searchQuery.trim());

      const bkRes = await fetch(`/api/admin/cabs/bookings?${qs.toString()}`, {
        headers: resolvedAuthHeaders(),
        cache: 'no-store',
      });

      if (bkRes.ok) {
        const data = await bkRes.json();
        const list = data.bookings || [];
        setBookings(list);
        if (!selectedIdRef.current && list.length > 0) {
          setSelectedId(list[0].id);
        }
      } else {
        const errData = await bkRes.json().catch(() => ({}));
        setLoadError(errData.error || `Failed to load bookings (HTTP ${bkRes.status}).`);
      }
    } catch {
      setLoadError('Network error loading cab bookings.');
    } finally {
      setLoading(false);
    }
  }, [embeddedToken, user, searchQuery, resolvedAuthHeaders]);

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
          ...resolvedAuthHeaders(),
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
        `Saved ${data.booking.referenceId} (${data.booking.status}). Customer email notification logged.`
      );
      await loadAdminData();
      onDataChanged?.();
    } catch {
      setSaveError('Network error saving updates.');
    }
  };

  if (!isEmbedded && !isAuthReady) {
    return (
      <div className="min-h-screen bg-bg text-text flex items-center justify-center">
        <p className="text-base text-text-2">Checking staff authorization...</p>
      </div>
    );
  }

  if (!isEmbedded && (!user || user.role !== 'admin')) {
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

  const filteredBookings =
    stageFilter === 'ALL'
      ? bookings
      : bookings.filter(b => {
          const stageObj = CAB_BOARD_STAGES.find(s => s.id === stageFilter);
          return stageObj ? stageObj.matchBooking(b) : true;
        });

  return (
    <div className={isEmbedded ? 'space-y-6' : 'min-h-screen flex flex-col bg-bg text-text'}>
      {!isEmbedded && <Header />}

      <main className={isEmbedded ? 'space-y-6' : 'flex-1 section bg-surface/50'}>
        <div className={isEmbedded ? 'space-y-6' : 'container-page space-y-6'}>
          {/* Purpose Banner + View Mode */}
          <div className="rounded-card border border-line-soft bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-text-2">
                <strong className="text-text">What this page is for:</strong> Verify cab availability, send custom fare quotes, and assign drivers. Supplier costs stay private.
              </p>
              <p className="text-xs text-accent font-semibold mt-1">
                Next action: Check &ldquo;New&rdquo; or &ldquo;Confirmed&rdquo; requests below and assign driver details before pickup.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`min-h-[40px] px-3.5 rounded-btn text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
                  viewMode === 'board'
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface border-line-soft text-text-2'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Status Board</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`min-h-[40px] px-3.5 rounded-btn text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface border-line-soft text-text-2'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Flat List</span>
              </button>
              <button
                type="button"
                onClick={() => loadAdminData()}
                className="min-h-[40px] px-3.5 rounded-btn border border-line bg-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {loadError && (
            <div role="alert" className="p-4 rounded-card bg-notice-bg border border-notice-line flex items-start gap-3 text-sm text-danger">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold block">Could not load bookings</strong>
                <span>{loadError}</span>
              </div>
            </div>
          )}

          {/* 7-Stage Pipeline Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setStageFilter('ALL')}
              className={`p-3 rounded-card border text-left transition-all cursor-pointer min-h-[44px] ${
                stageFilter === 'ALL'
                  ? 'border-accent bg-accent/10 ring-1 ring-accent'
                  : 'border-line-soft bg-white hover:border-line'
              }`}
            >
              <span className="text-text-2 font-semibold block truncate">All stages</span>
              <strong className="text-lg font-bold text-text tabular-nums">{bookings.length}</strong>
            </button>
            {CAB_BOARD_STAGES.map(stage => {
              const count = bookings.filter(b => stage.matchBooking(b)).length;
              const active = stageFilter === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setStageFilter(active ? 'ALL' : (stage.id as CabStageFilter))}
                  className={`p-3 rounded-card border text-left transition-all cursor-pointer min-h-[44px] ${
                    active
                      ? 'border-accent bg-accent/10 ring-1 ring-accent'
                      : 'border-line-soft bg-white hover:border-line'
                  }`}
                >
                  <span className="text-text-2 font-semibold block truncate">{stage.label}</span>
                  <strong className="text-lg font-bold text-text tabular-nums">{count}</strong>
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="rounded-card border border-line-soft bg-white p-3.5">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-text-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search Booking ID, customer name, phone or city..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-input border border-line text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 5 Cols: Grouped Status Board or Flat Queue */}
            <div className="lg:col-span-5 space-y-4">
              {filteredBookings.length === 0 ? (
                <div className="p-6 rounded-card border border-line-soft bg-white text-sm text-text-2">
                  No cab bookings in this stage right now.
                </div>
              ) : viewMode === 'board' && stageFilter === 'ALL' ? (
                <div className="space-y-4 max-h-[820px] overflow-y-auto pr-1">
                  {CAB_BOARD_STAGES.map(stage => {
                    const groupItems = filteredBookings.filter(b => stage.matchBooking(b));
                    if (groupItems.length === 0) return null;
                    return (
                      <div key={stage.id} className="space-y-2">
                        <div className="flex items-center justify-between px-1">
                          <h2 className="text-xs font-bold uppercase tracking-wider text-text-2">
                            {stage.label} ({groupItems.length})
                          </h2>
                          <span className="text-[11px] text-text-3">{stage.description}</span>
                        </div>
                        <div className="space-y-2">
                          {groupItems.map(b => {
                            const isSelected = b.id === activeBooking?.id;
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => setSelectedId(b.id)}
                                className={`w-full text-left rounded-card border p-3.5 transition-all cursor-pointer space-y-1.5 ${
                                  isSelected
                                    ? 'border-accent bg-white ring-2 ring-accent shadow-sh-1'
                                    : 'border-line-soft bg-white hover:border-text'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-text">{b.referenceId}</span>
                                  <BookingStatusBadge status={b.status} />
                                </div>
                                <p className="text-sm font-semibold text-text">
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
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3 max-h-[820px] overflow-y-auto pr-1">
                  {filteredBookings.map(b => {
                    const isSelected = b.id === activeBooking?.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedId(b.id)}
                        className={`w-full text-left rounded-card border p-4 transition-all cursor-pointer space-y-2 ${
                          isSelected
                            ? 'border-accent bg-white ring-2 ring-accent shadow-sh-1'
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

      {!isEmbedded && <Footer />}
    </div>
  );
};

export default AdminCabsPage;
