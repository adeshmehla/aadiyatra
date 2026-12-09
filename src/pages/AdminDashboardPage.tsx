import React, { useState, useEffect, useCallback } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Car,
  Package,
  Settings,
  Lock,
  RefreshCw,
  PhoneCall,
  Mail,
  MessageCircle,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Save,
  ShieldAlert,
  Bell,
} from 'lucide-react';
import { ConsoleShell } from '../components/ConsoleShell';
import { useAuth } from '../context/AuthContext';
import {
  INQUIRY_STATUS_OPTIONS,
  InquiryStatusValue,
  formatWhatsAppUrl,
} from '../config/adminReadiness';
import { AdminHotelsPage, HotelSubTab } from './AdminHotelsPage';
import { AdminCabsPage, CabStageFilter } from './AdminCabsPage';

export type AdminWorkspace = 'overview' | 'hotels' | 'cabs' | 'packages' | 'system';

interface AdminDashboardPageProps {
  defaultWorkspace?: AdminWorkspace;
}

interface PackageInquiryItem {
  id: string;
  packageName: string;
  durationText: string;
  pickupCity: string;
  travelDate: string;
  travellersSummary: string;
  pricePerPerson: number;
  totalPartyPrice: number;
  selectedSummary: string;
  name: string;
  phone: string;
  email: string;
  specialRequests: string;
  status?: InquiryStatusValue;
  adminNotes?: string;
  updatedAt?: string;
  createdAt: string;
}

interface SystemHealth {
  storageMode: string;
  supabaseConnected: boolean;
  supabaseError?: string | null;
  gmailConfigured: boolean;
  adminAlertEmail?: string | null;
}

interface OverviewMetrics {
  newApplications: number;
  hotelsWaitingReview: number;
  priceChangeRequests: number;
  ownerEditsWaiting: number;
  newCabBookings: number;
  quotesWaitingCustomer: number;
  packageInquiriesNew: number;
  systemProblems: number;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  defaultWorkspace = 'overview',
}) => {
  const navigate = useNavigate();
  const { user, token: accessToken, isAuthReady: authReady, isConfigured: browserConfigured, logout } = useAuth();
  const adminRole = user?.role || null;
  const adminEmail = user?.email || '';

  const [workspace, setWorkspace] = useState<AdminWorkspace>(defaultWorkspace);
  const [hotelsSubTabHint, setHotelsSubTabHint] = useState<{ tab: HotelSubTab; seq: number } | undefined>(undefined);
  const [cabStageHint, setCabStageHint] = useState<{ stage: CabStageFilter; seq: number } | undefined>(undefined);

  // Overview + System metrics
  const [metrics, setMetrics] = useState<OverviewMetrics>({
    newApplications: 0,
    hotelsWaitingReview: 0,
    priceChangeRequests: 0,
    ownerEditsWaiting: 0,
    newCabBookings: 0,
    quotesWaitingCustomer: 0,
    packageInquiriesNew: 0,
    systemProblems: 0,
  });
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [systemStatus, setSystemStatus] = useState<SystemHealth | null>(null);
  const [systemNotifications, setSystemNotifications] = useState<any[]>([]);
  const [minAdvanceHours, setMinAdvanceHours] = useState<number>(4);
  const [testingEmail, setTestingEmail] = useState(false);
  const [systemMsg, setSystemMsg] = useState<string | null>(null);
  const [systemErr, setSystemErr] = useState<string | null>(null);

  // Package inquiries state
  const [inquiries, setInquiries] = useState<PackageInquiryItem[]>([]);
  const [inqSearch, setInqSearch] = useState('');
  const [inqStatusFilter, setInqStatusFilter] = useState<'ALL' | InquiryStatusValue>('ALL');
  const [inqLoading, setInqLoading] = useState(false);
  const [inqError, setInqError] = useState<string | null>(null);
  const [inqNotice, setInqNotice] = useState<string | null>(null);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, InquiryStatusValue>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingInqId, setSavingInqId] = useState<string | null>(null);

  useEffect(() => {
    setWorkspace(defaultWorkspace);
  }, [defaultWorkspace]);

  useEffect(() => {
    document.title = 'AadiYatra Operations Console';
  }, []);

  const loadOverviewAndHealth = useCallback(async () => {
    if (!accessToken || adminRole !== 'admin') return;
    setMetricsLoading(true);
    try {
      const auth = { Authorization: `Bearer ${accessToken}` };
      const [hotelsRes, appsRes, cabsRes, inqRes, statusRes, cfgRes] = await Promise.all([
        fetch('/api/admin/hotels', { headers: auth, cache: 'no-store' }),
        fetch('/api/admin/hotels/applications', { headers: auth, cache: 'no-store' }),
        fetch('/api/admin/cabs/bookings', { headers: auth, cache: 'no-store' }),
        fetch('/api/admin/cabs/package-inquiries', { headers: auth, cache: 'no-store' }),
        fetch('/api/admin/cabs/status', { headers: auth, cache: 'no-store' }),
        fetch('/api/admin/cabs/config', { headers: auth, cache: 'no-store' }),
      ]);

      const hotelsData = hotelsRes.ok ? await hotelsRes.json().catch(() => ({})) : {};
      const appsData = appsRes.ok ? await appsRes.json().catch(() => ({})) : {};
      const cabsData = cabsRes.ok ? await cabsRes.json().catch(() => ({})) : {};
      const inqData = inqRes.ok ? await inqRes.json().catch(() => ({})) : {};
      const statusData = statusRes.ok ? await statusRes.json().catch(() => null) : null;
      const cfgData = cfgRes.ok ? await cfgRes.json().catch(() => null) : null;

      const hotelsList: any[] = hotelsData.hotels || [];
      const rateChangesList: any[] = hotelsData.rateChanges || [];
      const appsList: any[] = appsData.applications || [];
      const bookingsList: any[] = cabsData.bookings || [];
      const inqList: PackageInquiryItem[] = inqData.inquiries || [];

      let problems = 0;
      if (statusData) {
        setSystemStatus(statusData);
        if (!statusData.supabaseConnected) problems += 1;
        if (!statusData.gmailConfigured) problems += 1;
      }
      setSystemNotifications(cabsData.notifications || []);
      if (cfgData?.config?.minAdvanceHours) {
        setMinAdvanceHours(cfgData.config.minAdvanceHours);
      }

      setMetrics({
        newApplications: appsList.filter(a => a.status === 'new').length,
        hotelsWaitingReview: hotelsList.filter(h => h.status === 'pending_review').length,
        priceChangeRequests: rateChangesList.filter(rc => rc.status === 'pending').length,
        ownerEditsWaiting: hotelsList.filter(h => Boolean(h.pending_changes)).length,
        newCabBookings: bookingsList.filter(
          b => b.status === 'Request Received' || b.status === 'Under Verification'
        ).length,
        quotesWaitingCustomer: bookingsList.filter(b => b.status === 'Awaiting Customer Approval')
          .length,
        packageInquiriesNew: inqList.filter(i => !i.status || i.status === 'new').length,
        systemProblems: problems,
      });
    } catch {
      // Non-fatal
    } finally {
      setMetricsLoading(false);
    }
  }, [accessToken, adminRole]);

  const loadPackageInquiries = useCallback(async () => {
    if (!accessToken || adminRole !== 'admin') return;
    setInqLoading(true);
    setInqError(null);
    try {
      const qs = new URLSearchParams();
      if (inqSearch.trim()) qs.set('search', inqSearch.trim());
      if (inqStatusFilter !== 'ALL') qs.set('status', inqStatusFilter);
      const res = await fetch(`/api/admin/cabs/package-inquiries?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setInqError(data.error || `Failed to load package inquiries (HTTP ${res.status}).`);
      } else {
        const list: PackageInquiryItem[] = data.inquiries || [];
        setInquiries(list);
        const stMap: Record<string, InquiryStatusValue> = {};
        const noteMap: Record<string, string> = {};
        for (const row of list) {
          stMap[row.id] = row.status || 'new';
          noteMap[row.id] = row.adminNotes || '';
        }
        setDraftStatuses(stMap);
        setDraftNotes(noteMap);
      }
    } catch {
      setInqError('Network error loading package inquiries.');
    } finally {
      setInqLoading(false);
    }
  }, [accessToken, adminRole, inqSearch, inqStatusFilter]);

  useEffect(() => {
    loadOverviewAndHealth();
  }, [loadOverviewAndHealth]);

  useEffect(() => {
    if (workspace === 'packages') {
      loadPackageInquiries();
    }
  }, [workspace, loadPackageInquiries]);

  const handleSaveInquiry = async (id: string) => {
    if (!accessToken) return;
    setSavingInqId(id);
    setInqError(null);
    setInqNotice(null);
    try {
      const res = await fetch(`/api/admin/cabs/package-inquiries/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          status: draftStatuses[id] || 'new',
          adminNotes: draftNotes[id] ?? '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setInqError(data.error || 'Could not update inquiry.');
        return;
      }
      setInqNotice('Inquiry status and notes saved.');
      await Promise.all([loadPackageInquiries(), loadOverviewAndHealth()]);
    } catch {
      setInqError('Network error saving inquiry update.');
    } finally {
      setSavingInqId(null);
    }
  };

  const handleSendTestEmail = async () => {
    if (!accessToken) return;
    setTestingEmail(true);
    setSystemMsg(null);
    setSystemErr(null);
    try {
      const res = await fetch('/api/admin/cabs/test-email', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSystemErr(data.reason || 'Test email failed. Check server email settings.');
      } else {
        setSystemMsg('Test notification email sent to admin alert inbox.');
      }
    } catch {
      setSystemErr('Network error sending test email.');
    } finally {
      setTestingEmail(false);
    }
  };

  const handleSaveMinAdvanceHours = async () => {
    if (!accessToken) return;
    setSystemMsg(null);
    setSystemErr(null);
    try {
      const res = await fetch('/api/admin/cabs/config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ minAdvanceHours }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSystemErr(data.error || 'Could not save minimum advance cutoff.');
        return;
      }
      setSystemMsg(`Minimum advance booking cutoff updated to ${data.config.minAdvanceHours} hours.`);
    } catch {
      setSystemErr('Network error updating cutoff.');
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login?redirect=/admin', { replace: true });
  };

  const openHotelsTab = (tab: HotelSubTab) => {
    setHotelsSubTabHint({ tab, seq: Date.now() });
    setWorkspace('hotels');
  };

  const openCabsStage = (stage: CabStageFilter) => {
    setCabStageHint({ stage, seq: Date.now() });
    setWorkspace('cabs');
  };

  const openPackageLeadQueue = () => {
    setInqStatusFilter('new');
    setWorkspace('packages');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-bg text-text flex items-center justify-center">
        <p className="text-base text-text-2">Verifying AadiYatra administrator session...</p>
      </div>
    );
  }

  if (!browserConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-4 text-text">
        <div className="max-w-xl w-full rounded-card border border-notice-line bg-notice-bg p-8 space-y-4">
          <h1 className="text-2xl font-bold text-[#44350B]">
            Admin Console Configuration Needed
          </h1>
          <p className="text-sm text-[#5B4710] leading-relaxed">
            Client authentication settings are not connected in this deployment yet. Please configure your hosting environment keys and redeploy.
          </p>
          <Link to="/" className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  if (!accessToken) {
    return <Navigate to="/login?redirect=/admin" replace />;
  }

  if (adminRole !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-4 text-text">
        <div className="max-w-md w-full rounded-card border border-line bg-white p-6 sm:p-8 shadow-sh-1 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-notice-bg text-danger flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-text">Administrator Access Required</h1>
          <p className="text-sm text-text-2">
            Signed in as <strong>{adminEmail}</strong> (role: <strong>{adminRole}</strong>), which does not have admin permissions.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
            <button
              type="button"
              onClick={handleSignOut}
              className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm cursor-pointer"
            >
              Sign out &amp; switch account
            </button>
            <Link
              to="/"
              className="min-h-[44px] px-5 rounded-btn border border-line bg-surface inline-flex items-center justify-center text-sm font-semibold"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const hotelsBadge =
    metrics.newApplications +
    metrics.hotelsWaitingReview +
    metrics.priceChangeRequests +
    metrics.ownerEditsWaiting;
  const cabsBadge = metrics.newCabBookings + metrics.quotesWaitingCustomer;
  const totalActionsNeeded =
    hotelsBadge + cabsBadge + metrics.packageInquiriesNew + metrics.systemProblems;

  const workspaceMeta: Record<AdminWorkspace, { title: string; subtitle: string }> = {
    overview: {
      title: 'Overview',
      subtitle: 'See everything that needs your attention today and jump straight to the right queue.',
    },
    hotels: {
      title: 'Hotels',
      subtitle: 'Review partner applications, approve properties and rates, and manage partner logins.',
    },
    cabs: {
      title: 'Cab bookings',
      subtitle: 'Verify trip requests, send quotes, and assign confirmed drivers.',
    },
    packages: {
      title: 'Package inquiries',
      subtitle: 'Track callback and quote leads through New, Contacted, Quoted, Booked, and Lost.',
    },
    system: {
      title: 'System',
      subtitle: 'Check database storage, email alerts, booking rules, and recent notifications.',
    },
  };

  const activeMeta = workspaceMeta[workspace];

  const actionCards = [
    {
      id: 'new-apps',
      title: 'New hotel applications',
      count: metrics.newApplications,
      description: 'Properties that applied on /partners and are waiting for your call or invite.',
      actionLabel: 'Open Applications',
      onClick: () => openHotelsTab('applications'),
    },
    {
      id: 'hotels-review',
      title: 'Hotels waiting for review',
      count: metrics.hotelsWaitingReview,
      description: 'Completed drafts submitted by owners ready for your publish check.',
      actionLabel: 'Open Review queue',
      onClick: () => openHotelsTab('review'),
    },
    {
      id: 'price-changes',
      title: 'Price-change requests',
      count: metrics.priceChangeRequests,
      description: 'Live partner properties asking to update their private tariff.',
      actionLabel: 'Review price requests',
      onClick: () => openHotelsTab('review'),
    },
    {
      id: 'owner-edits',
      title: 'Owner edits waiting',
      count: metrics.ownerEditsWaiting,
      description: 'Live hotels with updated details waiting for your before-and-after review.',
      actionLabel: 'Review changes',
      onClick: () => openHotelsTab('review'),
    },
    {
      id: 'new-cabs',
      title: 'New cab bookings',
      count: metrics.newCabBookings,
      description: 'Fresh cab requests waiting for fare check or supplier confirmation.',
      actionLabel: 'Open New cabs',
      onClick: () => openCabsStage('new'),
    },
    {
      id: 'quotes-waiting',
      title: 'Quotes waiting for the customer',
      count: metrics.quotesWaitingCustomer,
      description: 'Bookings where you revised the fare and are waiting for customer approval.',
      actionLabel: 'Check waiting quotes',
      onClick: () => openCabsStage('waiting'),
    },
    {
      id: 'pkg-calls',
      title: 'Package inquiries to call',
      count: metrics.packageInquiriesNew,
      description: 'New package callback or quote leads not contacted yet.',
      actionLabel: 'Open New inquiries',
      onClick: openPackageLeadQueue,
    },
    {
      id: 'system-problems',
      title: 'System problems',
      count: metrics.systemProblems,
      description: 'Booking database or email notification issues requiring attention.',
      actionLabel: 'Check System health',
      onClick: () => setWorkspace('system'),
    },
  ];

  const pendingCards = actionCards.filter(c => c.count > 0);

  return (
    <ConsoleShell
      title={activeMeta.title}
      subtitle={activeMeta.subtitle}
      roleLabel="Admin"
      userEmail={adminEmail}
      activeNavId={workspace}
      onSelectNav={id => setWorkspace(id as AdminWorkspace)}
      onSignOut={handleSignOut}
      navItems={[
        {
          id: 'overview',
          label: 'Overview',
          badge: totalActionsNeeded,
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
        {
          id: 'hotels',
          label: 'Hotels',
          badge: hotelsBadge,
          icon: <Building2 className="w-4 h-4" />,
        },
        {
          id: 'cabs',
          label: 'Cab bookings',
          badge: cabsBadge,
          icon: <Car className="w-4 h-4" />,
        },
        {
          id: 'packages',
          label: 'Package inquiries',
          badge: metrics.packageInquiriesNew,
          icon: <Package className="w-4 h-4" />,
        },
        {
          id: 'system',
          label: 'System',
          badge: metrics.systemProblems,
          icon: <Settings className="w-4 h-4" />,
        },
      ]}
    >
      {/* Mobile-visible one-line "What this page is for" banner */}
      <div className="lg:hidden rounded-card border border-line-soft bg-white p-3.5 text-xs text-text-2">
        <strong className="text-text font-semibold block">{activeMeta.title}</strong>
        <span>{activeMeta.subtitle}</span>
      </div>

      {/* 1. OVERVIEW ("NEEDS YOUR ACTION") */}
      {workspace === 'overview' && (
        <div className="space-y-6">
          <div className="rounded-card border border-line-soft bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-text">Needs your action</h2>
              <p className="text-sm text-text-2 mt-0.5">
                Click any card below to jump straight to that pre-filtered queue.
              </p>
            </div>
            <button
              type="button"
              onClick={loadOverviewAndHealth}
              className="min-h-[44px] px-4 rounded-btn border border-line bg-surface hover:border-text text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${metricsLoading ? 'animate-spin' : ''}`} />
              <span>Refresh Summary</span>
            </button>
          </div>

          {totalActionsNeeded === 0 && !metricsLoading ? (
            <div className="rounded-card border border-accent/25 bg-accent-soft/50 p-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-accent mx-auto" />
              <h3 className="text-lg font-bold text-text">Nothing needs your action.</h3>
              <p className="text-sm text-text-2">
                All hotel applications, reviews, cab requests, inquiries, and system checks are up to date.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {pendingCards.map(card => (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onClick}
                  className={`p-5 rounded-card border text-left transition-all cursor-pointer flex flex-col justify-between gap-4 hover:shadow-sh-1 ${
                    card.id === 'system-problems'
                      ? 'border-danger/40 bg-notice-bg/70'
                      : 'border-line bg-white hover:border-accent'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-text-2">
                        {card.title}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-pill text-xs font-extrabold tabular-nums ${
                          card.id === 'system-problems'
                            ? 'bg-danger text-white'
                            : 'bg-accent text-white'
                        }`}
                      >
                        {card.count}
                      </span>
                    </div>
                    <p className="text-xs text-text-2 leading-relaxed">{card.description}</p>
                  </div>
                  <span className="text-xs font-bold text-accent inline-flex items-center gap-1">
                    <span>{card.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Quick Overview of all 8 tracked queues (even 0-count queues for reference) */}
          <div className="rounded-card border border-line-soft bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-text">All Operations Queues</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {actionCards.map(card => (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onClick}
                  className="p-3 rounded-input border border-line-soft bg-surface/60 hover:border-accent text-left cursor-pointer transition-colors"
                >
                  <span className="text-xs text-text-2 block truncate">{card.title}</span>
                  <strong className="text-lg font-bold text-text tabular-nums">{card.count}</strong>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. HOTELS WORKSPACE */}
      {workspace === 'hotels' && (
        <AdminHotelsPage
          embeddedToken={accessToken}
          embeddedEmail={adminEmail}
          initialSubTabHint={hotelsSubTabHint}
          onDataChanged={loadOverviewAndHealth}
        />
      )}

      {/* 3. CAB BOOKINGS WORKSPACE */}
      {workspace === 'cabs' && (
        <AdminCabsPage
          embeddedToken={accessToken}
          initialStageHint={cabStageHint}
          onDataChanged={loadOverviewAndHealth}
        />
      )}

      {/* 4. PACKAGE INQUIRIES WORKSPACE */}
      {workspace === 'packages' && (
        <div className="space-y-5">
          <div className="rounded-card border border-line-soft bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-xl font-bold text-text">Package Inquiries Pipeline</h2>
                <p className="text-xs text-text-2">
                  Next action: Call or WhatsApp &ldquo;New&rdquo; leads, send their custom quote, and save their pipeline status.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <input
                  type="search"
                  value={inqSearch}
                  onChange={e => setInqSearch(e.target.value)}
                  placeholder="Search name, phone, city..."
                  className="flex-1 sm:w-64 min-h-[44px] px-3.5 rounded-input border border-line text-sm"
                />
                <button
                  type="button"
                  onClick={loadPackageInquiries}
                  className="min-h-[44px] px-4 rounded-btn border border-line text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${inqLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {/* Inquiry Status Filter Pills */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setInqStatusFilter('ALL')}
                className={`min-h-[38px] px-3.5 rounded-pill text-xs font-semibold border cursor-pointer ${
                  inqStatusFilter === 'ALL'
                    ? 'bg-text text-white border-text'
                    : 'bg-surface border-line-soft text-text-2 hover:text-text'
                }`}
              >
                All Leads
              </button>
              {INQUIRY_STATUS_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setInqStatusFilter(opt.value)}
                  className={`min-h-[38px] px-3.5 rounded-pill text-xs font-semibold border cursor-pointer ${
                    inqStatusFilter === opt.value
                      ? 'bg-accent text-white border-accent'
                      : 'bg-surface border-line-soft text-text-2 hover:text-text'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {inqError && (
            <div role="alert" className="p-4 rounded-card bg-notice-bg border border-notice-line text-sm text-danger">
              {inqError}
            </div>
          )}
          {inqNotice && (
            <div className="p-3.5 rounded-card bg-accent-soft border border-accent/25 text-sm text-accent font-medium">
              {inqNotice}
            </div>
          )}

          {inquiries.length === 0 && !inqLoading ? (
            <div className="rounded-card border border-line-soft bg-white p-10 text-center text-sm text-text-2">
              No package inquiries match this filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {inquiries.map(item => {
                const currentStatus = draftStatuses[item.id] || item.status || 'new';
                const statusMeta =
                  INQUIRY_STATUS_OPTIONS.find(o => o.value === currentStatus) ||
                  INQUIRY_STATUS_OPTIONS[0];
                const waUrl = formatWhatsAppUrl(
                  item.phone,
                  `Namaste ${item.name}, following up from AadiYatra on your ${item.packageName} enquiry (${item.pickupCity || 'Custom pickup'}).`
                );

                return (
                  <div
                    key={item.id}
                    className="rounded-card border border-line-soft bg-white p-5 space-y-4 shadow-sh-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className={`px-2.5 py-0.5 rounded-pill text-[11px] font-bold ${statusMeta.badgeClass}`}>
                            {statusMeta.label}
                          </span>
                          <span className="text-xs font-bold uppercase text-accent">
                            {item.pickupCity || 'Custom Pickup'} · {item.travelDate || 'Flexible Dates'}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-text">{item.packageName}</h3>
                        <p className="text-xs text-text-2">{item.durationText}</p>
                      </div>
                      <span className="text-xs font-bold text-text tabular-nums bg-surface px-2.5 py-1 rounded-pill border border-line-soft shrink-0">
                        ₹{Number(item.totalPartyPrice || 0).toLocaleString('en-IN')} est.
                      </span>
                    </div>

                    <div className="p-3 rounded-input bg-surface border border-line-soft text-xs space-y-1 text-text-2">
                      <p>
                        <strong>Travellers:</strong> {item.travellersSummary || 'N/A'}
                      </p>
                      {item.selectedSummary && (
                        <p>
                          <strong>Selections:</strong> {item.selectedSummary}
                        </p>
                      )}
                      {item.specialRequests && (
                        <p>
                          <strong>Customer notes:</strong> {item.specialRequests}
                        </p>
                      )}
                    </div>

                    {/* Customer Contact Bar: Click-to-call, WhatsApp, Email */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <div>
                        <strong className="text-sm text-text block">{item.name}</strong>
                        <span className="text-text-3">
                          {new Date(item.createdAt).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`tel:${item.phone}`}
                          className="min-h-[40px] px-3 rounded-btn bg-accent text-white font-semibold inline-flex items-center gap-1.5"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Call {item.phone}</span>
                        </a>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-3 rounded-btn border border-accent bg-accent-soft text-accent font-semibold inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                        {item.email && (
                          <a
                            href={`mailto:${item.email}`}
                            className="min-h-[40px] px-3 rounded-btn border border-line bg-white font-semibold inline-flex items-center gap-1.5"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Status & Internal Follow-up Notes */}
                    <div className="pt-3 border-t border-line-soft space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-text-2 mb-1">
                            Pipeline status
                          </label>
                          <select
                            value={currentStatus}
                            onChange={e =>
                              setDraftStatuses(prev => ({
                                ...prev,
                                [item.id]: e.target.value as InquiryStatusValue,
                              }))
                            }
                            className="w-full min-h-[40px] px-2.5 rounded-input border border-line bg-white text-xs font-semibold"
                          >
                            {INQUIRY_STATUS_OPTIONS.map(opt => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-text-2 mb-1">
                            Follow-up notes
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={draftNotes[item.id] ?? ''}
                              onChange={e =>
                                setDraftNotes(prev => ({ ...prev, [item.id]: e.target.value }))
                              }
                              placeholder="Quoted ₹..., follow up tomorrow..."
                              className="flex-1 min-h-[40px] px-3 rounded-input border border-line text-xs bg-white"
                            />
                            <button
                              type="button"
                              disabled={savingInqId === item.id}
                              onClick={() => handleSaveInquiry(item.id)}
                              className="min-h-[40px] px-3.5 rounded-btn bg-text text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60 shrink-0"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>{savingInqId === item.id ? 'Saving...' : 'Save'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5. SYSTEM WORKSPACE */}
      {workspace === 'system' && (
        <div className="space-y-6">
          <div className="rounded-card border border-line-soft bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-text">System Health &amp; Operations Rules</h2>
              <p className="text-xs text-text-2 mt-0.5">
                Next action: Confirm database storage and alert email show green before accepting live bookings.
              </p>
            </div>
            <button
              type="button"
              onClick={loadOverviewAndHealth}
              className="min-h-[44px] px-4 rounded-btn border border-line text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${metricsLoading ? 'animate-spin' : ''}`} />
              <span>Re-check System</span>
            </button>
          </div>

          {systemErr && (
            <div role="alert" className="p-4 rounded-card bg-notice-bg border border-notice-line flex items-center gap-2 text-sm text-danger">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{systemErr}</span>
            </div>
          )}
          {systemMsg && (
            <div className="p-4 rounded-card bg-accent-soft border border-accent/25 text-sm font-medium text-accent">
              {systemMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Database Check */}
            <div className="rounded-card border border-line-soft bg-white p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-text">Booking Database</h3>
                <span
                  className={`px-3 py-1 rounded-pill text-xs font-bold border ${
                    systemStatus?.supabaseConnected
                      ? 'bg-accent-soft text-accent border-accent/25'
                      : 'bg-notice-bg text-danger border-notice-line'
                  }`}
                >
                  {systemStatus?.supabaseConnected ? 'Connected' : 'Problem Detected'}
                </span>
              </div>
              {systemStatus?.supabaseConnected ? (
                <p className="text-sm text-text-2">
                  Bookings, hotels, and package leads are saving permanently to PostgreSQL.
                </p>
              ) : (
                <div className="p-3.5 rounded-input bg-notice-bg border border-notice-line text-xs text-danger space-y-1">
                  <strong className="flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Database needs configuration</span>
                  </strong>
                  <p>
                    {systemStatus?.supabaseError
                      ? `Database returned: ${systemStatus.supabaseError}`
                      : 'Running on temporary container storage instead of persistent database. Add your server database URL and admin key in hosting project settings and redeploy.'}
                  </p>
                </div>
              )}
            </div>

            {/* Email Alerts Check */}
            <div className="rounded-card border border-line-soft bg-white p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-text">Email Notifications</h3>
                <span
                  className={`px-3 py-1 rounded-pill text-xs font-bold border ${
                    systemStatus?.gmailConfigured
                      ? 'bg-accent-soft text-accent border-accent/25'
                      : 'bg-notice-bg text-danger border-notice-line'
                  }`}
                >
                  {systemStatus?.gmailConfigured ? 'Ready' : 'Not Configured'}
                </span>
              </div>
              <p className="text-sm text-text-2">
                {systemStatus?.gmailConfigured
                  ? `Customer confirmations and admin alerts are sent via ${systemStatus.adminAlertEmail}.`
                  : 'Email credentials are not configured on the server yet, so customer and admin alert emails are paused.'}
              </p>
              <button
                type="button"
                disabled={testingEmail}
                onClick={handleSendTestEmail}
                className="min-h-[44px] px-4 rounded-btn border border-line hover:border-text bg-surface text-xs font-semibold text-text cursor-pointer disabled:opacity-50"
              >
                {testingEmail ? 'Sending Test Email...' : 'Send Test Alert Email'}
              </button>
            </div>
          </div>

          {/* Booking Window Rule */}
          <div className="rounded-card border border-line-soft bg-white p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-text">Cab Minimum Advance Cutoff</h3>
              <p className="text-xs text-text-2 mt-0.5">
                How many hours before pickup customers can still submit an online cab booking.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="system-min-adv-hours"
                type="number"
                min={12}
                max={336}
                value={minAdvanceHours}
                onChange={e => setMinAdvanceHours(Number(e.target.value))}
                className="w-24 min-h-[44px] px-3 rounded-input border border-line text-sm font-semibold"
              />
              <span className="text-xs text-text-2">hours</span>
              <button
                type="button"
                onClick={handleSaveMinAdvanceHours}
                className="min-h-[44px] px-4 rounded-btn bg-accent text-white text-xs font-semibold cursor-pointer"
              >
                Save Rule
              </button>
            </div>
          </div>

          {/* Notification Log */}
          <div className="rounded-card border border-line-soft bg-white p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-accent" />
              <h3 className="text-base font-bold text-text">Recent Notification Events</h3>
            </div>
            {systemNotifications.length === 0 ? (
              <p className="text-xs text-text-2">No recent booking notification events.</p>
            ) : (
              <ul className="space-y-2 max-h-64 overflow-y-auto text-xs">
                {systemNotifications.slice(0, 20).map((n: any) => (
                  <li key={n.id} className="p-3 rounded-input bg-surface border border-line-soft">
                    <span className="font-semibold text-text block">{n.eventType}</span>
                    <span className="text-text-2">{n.message}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </ConsoleShell>
  );
};

export default AdminDashboardPage;
