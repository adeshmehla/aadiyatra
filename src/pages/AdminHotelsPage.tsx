import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Lock,
  Plus,
  Save,
  Upload,
  ArrowUp,
  ArrowDown,
  XCircle,
  PauseCircle,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { getBrowserSupabase, isBrowserSupabaseConfigured } from '../lib/supabase';

const AMENITY_OPTIONS = [
  { id: 'lift', label: 'Elevator / Lift' },
  { id: 'restaurant', label: 'In-House Restaurant' },
  { id: 'room_service', label: 'Room Service' },
  { id: 'wifi', label: 'Wi-Fi Access' },
  { id: 'parking', label: 'On-Site Parking' },
  { id: 'hot_water', label: '24hr Hot Water' },
  { id: 'heater', label: 'Room Heating' },
  { id: 'mountain_view', label: 'Mountain View' },
  { id: 'garden', label: 'Garden / Lawn' },
  { id: 'power_backup', label: 'Power Backup' },
];

const MEAL_PLAN_OPTIONS = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'breakfast_or_dinner', label: 'Breakfast OR Dinner (1 meal)' },
  { id: 'lunch', label: 'Lunch' },
];

const IMAGE_CATEGORIES = ['room', 'exterior', 'bathroom', 'view', 'common', 'food', 'road'] as const;

interface RateRow {
  id?: string;
  occupancy_label: string;
  rooms: number;
  persons: number;
  rate_per_person: number | string;
  basis: string;
  basis_confirmed: boolean;
  includes_tax: boolean | null;
  season: string;
  valid_from: string;
  valid_to: string;
}

interface HotelAdminRecord {
  id: string;
  slug: string;
  name: string;
  destination: string;
  area: string | null;
  address: string | null;
  location_note: string | null;
  star_claim: string | null;
  star_verified: boolean;
  property_type: 'hotel' | 'homestay' | 'resort' | 'camp';
  meal_plan_label: string | null;
  meal_plans: string[];
  meal_timings: Record<string, string> | null;
  amenities: string[];
  notes: string[];
  status: 'draft' | 'pending_review' | 'approved' | 'rejected' | 'suspended';
  review_note: string | null;
  pending_changes: Record<string, any> | null;
  verified_by_team: boolean;
  verified_on: string | null;
  source: 'admin' | 'owner';
  rates: RateRow[];
  privateDetails: {
    owner_name?: string | null;
    owner_phone?: string | null;
    owner_whatsapp?: string | null;
    owner_email?: string | null;
    gst_no?: string | null;
    registration_no?: string | null;
    notes_internal?: string | null;
  } | null;
  images: Array<{
    id: string;
    storage_path: string;
    category: string;
    caption: string | null;
    alt_text: string | null;
    source: string;
    taken_on: string | null;
    sort_order: number;
    status: 'pending' | 'approved' | 'rejected';
    signed_url: string | null;
  }>;
  missingChecklist: string[];
}

export const AdminHotelsPage: React.FC = () => {
  const supabase = getBrowserSupabase();
  const browserConfigured = isBrowserSupabaseConfigured();

  const [authReady, setAuthReady] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [adminRole, setAdminRole] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard data
  const [hotels, setHotels] = useState<HotelAdminRecord[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [destinations, setDestinations] = useState<string[]>([]);
  const [rateChanges, setRateChanges] = useState<any[]>([]);
  const [destFilter, setDestFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Selected hotel / Create mode / Tab
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'rates' | 'photos' | 'review' | 'rate_changes'>('details');

  // Form state
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formDestination, setFormDestination] = useState('manali');
  const [formArea, setFormArea] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formLocationNote, setFormLocationNote] = useState('');
  const [formPropertyType, setFormPropertyType] = useState<'hotel' | 'homestay' | 'resort' | 'camp'>('hotel');
  const [formStarClaim, setFormStarClaim] = useState('');
  const [formStarVerified, setFormStarVerified] = useState(false);
  const [formVerifiedTeam, setFormVerifiedTeam] = useState(false);
  const [formVerifiedOn, setFormVerifiedOn] = useState('');
  const [formMealLabel, setFormMealLabel] = useState('');
  const [formMealPlans, setFormMealPlans] = useState<string[]>([]);
  const [formBreakfastTime, setFormBreakfastTime] = useState('');
  const [formDinnerTime, setFormDinnerTime] = useState('');
  const [formKitchenTime, setFormKitchenTime] = useState('');
  const [formTimingsApplyNote, setFormTimingsApplyNote] = useState('');
  const [formAmenities, setFormAmenities] = useState<string[]>([]);
  const [formNotesText, setFormNotesText] = useState('');
  const [formRates, setFormRates] = useState<RateRow[]>([]);
  const [formPrivOwnerName, setFormPrivOwnerName] = useState('');
  const [formPrivPhone, setFormPrivPhone] = useState('');
  const [formPrivWhatsapp, setFormPrivWhatsapp] = useState('');
  const [formPrivEmail, setFormPrivEmail] = useState('');
  const [formPrivGst, setFormPrivGst] = useState('');
  const [formPrivReg, setFormPrivReg] = useState('');
  const [formPrivNotes, setFormPrivNotes] = useState('');

  // Photo upload state
  const [uploadCategory, setUploadCategory] = useState<string>('room');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadAltText, setUploadAltText] = useState('');
  const [uploadSource, setUploadSource] = useState<'aadiyatra-team' | 'hotel-provided'>('aadiyatra-team');
  const [uploadTakenOn, setUploadTakenOn] = useState('');
  const [uploadAutoApprove, setUploadAutoApprove] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Review reason state
  const [rejectReason, setRejectReason] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Admin Hotel Management | AadiYatra';
  }, []);

  const syncSupabaseSession = useCallback(async () => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    if (!session) {
      setAccessToken(null);
      setAdminRole(null);
      setAuthReady(true);
      return;
    }
    setAccessToken(session.access_token);
    setAdminEmail(session.user.email || '');

    // Verify admin role strictly via server endpoint (service_role) first, with direct RLS error surfaced
    try {
      const verifyRes = await fetch('/api/admin/hotels/session', {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: 'no-store',
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (verifyRes.ok && verifyData?.role === 'admin') {
        setLoginError(null);
        setAdminRole('admin');
        setAuthReady(true);
        return;
      }
      if (verifyData?.error) {
        setLoginError(verifyData.error);
      }
    } catch {
      // Fallback to direct browser profiles check below if local API unavailable
    }

    const { data: prof, error: profErr } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .maybeSingle();

    if (profErr) {
      setLoginError(`Supabase profiles check failed: ${profErr.message}`);
    }
    setAdminRole(prof?.role || 'unverified');
    setAuthReady(true);
  }, [supabase]);

  useEffect(() => {
    syncSupabaseSession();
    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      syncSupabaseSession();
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, [supabase, syncSupabaseSession]);

  const handleSupabaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoginError(null);
    setLoggingIn(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });
    setLoggingIn(false);
    if (error) {
      setLoginError(error.message);
      return;
    }
    await syncSupabaseSession();
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setAccessToken(null);
    setAdminRole(null);
  };

  const loadHotels = useCallback(async () => {
    if (!accessToken || adminRole !== 'admin') return;
    setLoading(true);
    setLoadError(null);
    try {
      const qs = new URLSearchParams();
      if (destFilter !== 'ALL') qs.set('destination', destFilter);
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (searchQuery.trim()) qs.set('search', searchQuery.trim());

      const res = await fetch(`/api/admin/hotels?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data.error || `Failed to load hotels (HTTP ${res.status}).`);
      } else {
        setHotels(data.hotels || []);
        setStatusCounts(data.statusCounts || {});
        setDestinations(data.destinations || []);
        setRateChanges(data.rateChanges || []);
        if (!selectedId && !isCreating && (data.hotels || []).length > 0) {
          setSelectedId(data.hotels[0].id);
        }
      }
    } catch {
      setLoadError('Network error loading hotel records.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, adminRole, destFilter, statusFilter, searchQuery, selectedId, isCreating]);

  useEffect(() => {
    loadHotels();
  }, [loadHotels]);

  const activeHotel = isCreating ? null : hotels.find(h => h.id === selectedId) || null;

  useEffect(() => {
    if (isCreating) return;
    if (!activeHotel) return;

    setFormName(activeHotel.name || '');
    setFormSlug(activeHotel.slug || '');
    setFormDestination(activeHotel.destination || 'manali');
    setFormArea(activeHotel.area || '');
    setFormAddress(activeHotel.address || '');
    setFormLocationNote(activeHotel.location_note || '');
    setFormPropertyType(activeHotel.property_type || 'hotel');
    setFormStarClaim(activeHotel.star_claim || '');
    setFormStarVerified(Boolean(activeHotel.star_verified));
    setFormVerifiedTeam(Boolean(activeHotel.verified_by_team));
    setFormVerifiedOn(activeHotel.verified_on || '');
    setFormMealLabel(activeHotel.meal_plan_label || '');
    setFormMealPlans(Array.isArray(activeHotel.meal_plans) ? activeHotel.meal_plans : []);
    setFormBreakfastTime(activeHotel.meal_timings?.breakfast || '');
    setFormDinnerTime(activeHotel.meal_timings?.dinner || '');
    setFormKitchenTime(activeHotel.meal_timings?.kitchen || '');
    setFormTimingsApplyNote(activeHotel.meal_timings?.applies_to || '');
    setFormAmenities(Array.isArray(activeHotel.amenities) ? activeHotel.amenities : []);
    setFormNotesText((activeHotel.notes || []).join('\n'));
    setFormRates(
      (activeHotel.rates || []).map(r => ({
        id: r.id,
        occupancy_label: r.occupancy_label,
        rooms: r.rooms,
        persons: r.persons,
        rate_per_person: r.rate_per_person,
        basis: r.basis || 'per_person_per_night',
        basis_confirmed: Boolean(r.basis_confirmed),
        includes_tax: r.includes_tax ?? null,
        season: r.season || 'standard',
        valid_from: r.valid_from || '',
        valid_to: r.valid_to || '',
      }))
    );
    setFormPrivOwnerName(activeHotel.privateDetails?.owner_name || '');
    setFormPrivPhone(activeHotel.privateDetails?.owner_phone || '');
    setFormPrivWhatsapp(activeHotel.privateDetails?.owner_whatsapp || '');
    setFormPrivEmail(activeHotel.privateDetails?.owner_email || '');
    setFormPrivGst(activeHotel.privateDetails?.gst_no || '');
    setFormPrivReg(activeHotel.privateDetails?.registration_no || '');
    setFormPrivNotes(activeHotel.privateDetails?.notes_internal || '');
    setRejectReason('');
  }, [activeHotel, isCreating]);

  const startNewHotel = () => {
    setIsCreating(true);
    setSelectedId(null);
    setActiveTab('details');
    setFormName('');
    setFormSlug('');
    setFormDestination('manali');
    setFormArea('');
    setFormAddress('');
    setFormLocationNote('');
    setFormPropertyType('hotel');
    setFormStarClaim('');
    setFormStarVerified(false);
    setFormVerifiedTeam(false);
    setFormVerifiedOn('');
    setFormMealLabel('');
    setFormMealPlans([]);
    setFormBreakfastTime('');
    setFormDinnerTime('');
    setFormKitchenTime('');
    setFormTimingsApplyNote('');
    setFormAmenities([]);
    setFormNotesText('');
    setFormRates([
      {
        occupancy_label: '1 Room - 2 Persons',
        rooms: 1,
        persons: 2,
        rate_per_person: '',
        basis: 'per_person_per_night',
        basis_confirmed: false,
        includes_tax: null,
        season: 'standard',
        valid_from: '',
        valid_to: '',
      },
    ]);
    setFormPrivOwnerName('');
    setFormPrivPhone('');
    setFormPrivWhatsapp('');
    setFormPrivEmail('');
    setFormPrivGst('');
    setFormPrivReg('');
    setFormPrivNotes('');
    setSaveError(null);
    setSaveMessage(null);
  };

  const handleSaveHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setSaveError(null);
    setSaveMessage(null);

    const payload = {
      name: formName,
      slug: formSlug,
      destination: formDestination,
      area: formArea || null,
      address: formAddress || null,
      location_note: formLocationNote || null,
      property_type: formPropertyType,
      star_claim: formStarClaim || null,
      star_verified: formStarVerified,
      verified_by_team: formVerifiedTeam,
      verified_on: formVerifiedTeam ? formVerifiedOn || null : null,
      meal_plan_label: formMealLabel || null,
      meal_plans: formMealPlans,
      meal_timings:
        formBreakfastTime || formDinnerTime || formKitchenTime || formTimingsApplyNote
          ? {
            breakfast: formBreakfastTime || undefined,
            dinner: formDinnerTime || undefined,
            kitchen: formKitchenTime || undefined,
            applies_to: formTimingsApplyNote || undefined,
          }
          : null,
      amenities: formAmenities,
      notes: formNotesText
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean),
      rates: formRates.filter(r => Number(r.rate_per_person) > 0 && Number(r.persons) > 0),
      privateDetails: {
        owner_name: formPrivOwnerName || null,
        owner_phone: formPrivPhone || null,
        owner_whatsapp: formPrivWhatsapp || null,
        owner_email: formPrivEmail || null,
        gst_no: formPrivGst || null,
        registration_no: formPrivReg || null,
        notes_internal: formPrivNotes || null,
      },
    };

    const url = isCreating ? '/api/admin/hotels' : `/api/admin/hotels/${activeHotel!.id}`;
    const method = isCreating ? 'POST' : 'PATCH';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Could not save hotel.');
        return;
      }
      setSaveMessage(isCreating ? 'Hotel draft created cleanly.' : 'Hotel & rates saved.');
      setIsCreating(false);
      if (data.hotel?.id) setSelectedId(data.hotel.id);
      await loadHotels();
    } catch {
      setSaveError('Network error saving hotel.');
    }
  };

  const handleReviewAction = async (action: 'approve' | 'reject' | 'suspend') => {
    if (!activeHotel || !accessToken) return;
    setSaveError(null);
    setSaveMessage(null);
    if (action === 'reject' && !rejectReason.trim()) {
      setSaveError('Please provide a rejection reason for the owner/team.');
      return;
    }

    const res = await fetch(`/api/admin/hotels/${activeHotel.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ action, reason: rejectReason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSaveError(data.error || 'Review action failed.');
      return;
    }
    setSaveMessage(`Hotel marked "${data.status}".`);
    await loadHotels();
  };

  const handleResolvePendingChanges = async (decision: 'apply' | 'reject') => {
    if (!activeHotel || !accessToken) return;
    const res = await fetch(`/api/admin/hotels/${activeHotel.id}/pending-changes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ decision, reviewNote: rejectReason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSaveError(data.error || 'Failed to resolve pending changes.');
      return;
    }
    setSaveMessage(decision === 'apply' ? 'Pending edits applied live.' : 'Pending edits rejected.');
    await loadHotels();
  };

  const handleResolveRateChange = async (changeId: string, decision: 'approve' | 'reject') => {
    if (!accessToken) return;
    const res = await fetch(`/api/admin/hotels/rate-changes/${changeId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ decision }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSaveError(data.error || 'Failed to process rate change.');
      return;
    }
    setSaveMessage(`Rate change ${decision === 'approve' ? 'approved & applied' : 'rejected'}.`);
    await loadHotels();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeHotel || !accessToken) return;

    setSaveError(null);
    setSaveMessage(null);
    setUploadingPhoto(true);

    try {
      const reader = new FileReader();
      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      const res = await fetch(`/api/admin/hotels/${activeHotel.id}/images`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          base64Data,
          category: uploadCategory,
          caption: uploadCaption,
          alt_text: uploadAltText || `${activeHotel.name} ${uploadCategory}`,
          source: uploadSource,
          taken_on: uploadTakenOn || null,
          autoApprove: uploadAutoApprove,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Photo upload failed.');
      } else {
        setUploadCaption('');
        setUploadAltText('');
        setSaveMessage('Photo sanitized (EXIF removed) and uploaded to private bucket.');
        await loadHotels();
      }
    } catch (err: any) {
      setSaveError(err?.message || 'Upload error.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleModerateImage = async (imageId: string, status: 'approved' | 'rejected') => {
    if (!activeHotel || !accessToken) return;
    const res = await fetch(`/api/admin/hotels/${activeHotel.id}/images/${imageId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setSaveMessage(`Photo marked ${status}.`);
      await loadHotels();
    }
  };

  const handleMoveImage = async (idx: number, dir: -1 | 1) => {
    if (!activeHotel || !accessToken) return;
    const imgs = [...activeHotel.images];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= imgs.length) return;
    const [moved] = imgs.splice(idx, 1);
    imgs.splice(targetIdx, 0, moved);

    await fetch(`/api/admin/hotels/${activeHotel.id}/images/reorder`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ orderedIds: imgs.map(i => i.id) }),
    });
    await loadHotels();
  };

  // ── AUTH GATE VIEW ────────────────────────────────────────────────────────
  if (!authReady) {
    return (
      <div className="min-h-screen bg-bg text-text flex items-center justify-center">
        <p className="text-base text-text-2">Checking Supabase administrator session...</p>
      </div>
    );
  }

  if (!browserConfigured) {
    return (
      <div className="min-h-screen flex flex-col bg-bg text-text">
        <Header />
        <main className="flex-1 section">
          <div className="container-page max-w-xl">
            <div className="rounded-card border border-notice-line bg-notice-bg p-8 space-y-4">
              <h1 className="text-2xl font-bold text-[#44350B]">
                Configure Publishable Supabase Variables
              </h1>
              <p className="text-sm text-[#5B4710] leading-relaxed">
                Add <code className="px-1.5 py-0.5 rounded bg-white">VITE_SUPABASE_URL</code> and{' '}
                <code className="px-1.5 py-0.5 rounded bg-white">VITE_SUPABASE_ANON_KEY</code> to your environment
                so staff can sign in via Supabase Auth (RLS + <code className="px-1">profiles.role = &apos;admin&apos;</code>).
              </p>
              <Link to="/admin/cabs" className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm">
                Return to Cab Operations Console
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!accessToken || adminRole !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col bg-bg text-text">
        <Header />
        <main className="flex-1 section">
          <div className="container-page max-w-md">
            <div className="rounded-card border border-line bg-white p-6 sm:p-8 shadow-sh-1 space-y-5">
              <div className="w-12 h-12 rounded-full bg-notice-bg text-danger flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="text-center space-y-1">
                <h1 className="text-2xl font-bold text-text">Hotel Admin Sign In</h1>
                <p className="text-sm text-text-2">
                  Enforced server-side via Supabase Auth &amp; <code className="text-xs">profiles.role = &apos;admin&apos;</code>.
                </p>
              </div>

              {accessToken && adminRole !== 'admin' && (
                <div className="p-3.5 rounded-input bg-notice-bg border border-notice-line text-sm text-[#5B4710] space-y-2">
                  <p>
                    Signed in as <strong>{adminEmail}</strong> (role: <strong>{adminRole}</strong>), which does not have admin privileges.
                  </p>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="text-xs font-bold underline cursor-pointer"
                  >
                    Sign out and switch account
                  </button>
                </div>
              )}

              {loginError && (
                <div role="alert" className="p-3 rounded-input bg-notice-bg border border-notice-line text-sm text-danger">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleSupabaseLogin} className="space-y-4">
                <div>
                  <label htmlFor="admin-hotel-email" className="block text-xs font-bold text-text mb-1">
                    Admin Email *
                  </label>
                  <input
                    id="admin-hotel-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    placeholder="admin@aadiyatra.in"
                    className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base"
                  />
                </div>
                <div>
                  <label htmlFor="admin-hotel-pass" className="block text-xs font-bold text-text mb-1">
                    Password *
                  </label>
                  <input
                    id="admin-hotel-pass"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white text-base"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="btn btn-primary w-full disabled:opacity-60"
                >
                  {loggingIn ? 'Verifying Admin...' : 'Sign In to Hotel Console'}
                </button>
              </form>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const pendingRateCount = rateChanges.filter(rc => rc.status === 'pending').length;

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <Header />

      <main className="flex-1 section bg-surface/40">
        <div className="container-page space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-line-soft">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-pill bg-accent text-white text-xs font-bold">
                  Admin Console
                </span>
                <span className="text-xs text-text-2">{adminEmail}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-xs font-semibold text-danger underline ml-2 cursor-pointer"
                >
                  Sign out
                </button>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-text flex items-center gap-2">
                <Building2 className="w-7 h-7 text-accent" />
                <span>Hotel Management &amp; Approvals</span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/admin/cabs"
                className="min-h-[44px] px-4 rounded-btn border border-line bg-white hover:border-text text-sm font-semibold inline-flex items-center"
              >
                Cab Operations Console
              </Link>
              <button
                type="button"
                onClick={startNewHotel}
                className="btn btn-primary min-h-[44px] h-[44px] px-4 text-sm"
              >
                <Plus className="w-4 h-4" />
                <span>New Hotel</span>
              </button>
            </div>
          </div>

          {/* Status Counts */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs">
            {(['approved', 'pending_review', 'draft', 'rejected', 'suspended'] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(statusFilter === st ? 'ALL' : st)}
                className={`p-3 rounded-card border text-left transition-all cursor-pointer min-h-[44px] ${statusFilter === st
                    ? 'border-accent bg-accent/10 ring-1 ring-accent'
                    : 'border-line-soft bg-white hover:border-line'
                  }`}
              >
                <span className="text-text-2 uppercase tracking-wider font-semibold block">
                  {st.replace('_', ' ')}
                </span>
                <strong className="text-xl font-bold text-text tabular-nums">
                  {statusCounts[st] ?? 0}
                </strong>
              </button>
            ))}

            <button
              type="button"
              onClick={() => setActiveTab('rate_changes')}
              className={`p-3 rounded-card border text-left transition-all cursor-pointer min-h-[44px] ${activeTab === 'rate_changes'
                  ? 'border-accent bg-notice-bg ring-1 ring-accent'
                  : 'border-line-soft bg-white hover:border-line'
                }`}
            >
              <span className="text-text-2 uppercase tracking-wider font-semibold block">
                Rate Requests
              </span>
              <strong className="text-xl font-bold text-danger tabular-nums">
                {pendingRateCount} pending
              </strong>
            </button>
          </div>

          {loadError && (
            <div className="p-4 rounded-card bg-notice-bg border border-notice-line text-sm text-danger">
              {loadError}
            </div>
          )}

          {/* Main 2-Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: Filters + Hotels List */}
            <div className="lg:col-span-4 space-y-4">
              <div className="p-4 rounded-card border border-line-soft bg-white space-y-3">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search hotel, slug or area..."
                  className="w-full min-h-[44px] px-3.5 rounded-input border border-line text-sm"
                />

                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Filter by destination"
                    value={destFilter}
                    onChange={e => setDestFilter(e.target.value)}
                    className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                  >
                    <option value="ALL">All Destinations</option>
                    {destinations.map(d => (
                      <option key={d} value={d}>
                        {d.toUpperCase()}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="approved">Approved</option>
                    <option value="pending_review">Pending Review</option>
                    <option value="draft">Draft</option>
                    <option value="rejected">Rejected</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={loadHotels}
                  className="w-full min-h-[44px] rounded-btn border border-line-soft hover:border-line text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh List</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {hotels.map(h => {
                  const active = !isCreating && h.id === selectedId;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setIsCreating(false);
                        setSelectedId(h.id);
                        setSaveError(null);
                        setSaveMessage(null);
                      }}
                      className={`w-full p-4 rounded-card border text-left transition-all cursor-pointer space-y-2 ${active
                          ? 'border-accent bg-white ring-2 ring-accent shadow-sh-1'
                          : 'border-line-soft bg-white hover:border-line'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-accent uppercase">
                            {h.destination} · {h.area || 'Area TBD'}
                          </span>
                          <h2 className="text-base font-bold text-text leading-snug">{h.name}</h2>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-pill text-xs font-bold uppercase shrink-0 ${h.status === 'approved'
                              ? 'bg-accent-soft text-accent'
                              : h.status === 'rejected' || h.status === 'suspended'
                                ? 'bg-notice-bg text-danger'
                                : 'bg-surface text-text-2'
                            }`}
                        >
                          {h.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {h.missingChecklist.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-pill bg-notice-bg border border-notice-line text-[#5B4710] font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{h.missingChecklist.length} Missing/Unconfirmed</span>
                          </span>
                        )}
                        {h.pending_changes && (
                          <span className="px-2 py-0.5 rounded-pill bg-accent text-white font-semibold">
                            Pending Edits
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: Editor / Photos / Review / Rate Changes */}
            <div className="lg:col-span-8 space-y-5">
              {/* Sub-nav Tabs */}
              <div className="flex flex-wrap gap-2 bg-white p-2 rounded-card border border-line-soft">
                {[
                  { id: 'details', label: 'Details & Private Info' },
                  { id: 'rates', label: 'Supplier Rates' },
                  { id: 'photos', label: 'Photos & Moderation', disabled: isCreating },
                  { id: 'review', label: 'Review & Diff', disabled: isCreating },
                  { id: 'rate_changes', label: `Rate Requests (${pendingRateCount})` },
                ].map(t => (
                  <button
                    key={t.id}
                    type="button"
                    disabled={t.disabled}
                    onClick={() => setActiveTab(t.id as any)}
                    className={`min-h-[44px] px-4 rounded-btn text-xs sm:text-sm font-semibold transition-all cursor-pointer disabled:opacity-40 ${activeTab === t.id
                        ? 'bg-accent text-white'
                        : 'text-text-2 hover:bg-surface hover:text-text'
                      }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {saveError && (
                <div role="alert" className="p-3.5 rounded-card bg-notice-bg border border-notice-line text-sm text-danger font-medium">
                  {saveError}
                </div>
              )}
              {saveMessage && (
                <div className="p-3.5 rounded-card bg-accent-soft border border-accent/25 text-sm text-accent font-medium">
                  {saveMessage}
                </div>
              )}

              {/* RATE CHANGES QUEUE */}
              {activeTab === 'rate_changes' && (
                <div className="rounded-card border border-line-soft bg-white p-6 space-y-4">
                  <h2 className="text-xl font-bold text-text">Owner Rate Change Requests</h2>
                  {rateChanges.length === 0 ? (
                    <p className="text-sm text-text-2">No rate change requests submitted yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {rateChanges.map(rc => {
                        const matchedHotel = hotels.find(h => h.id === rc.hotel_id);
                        return (
                          <div
                            key={rc.id}
                            className="p-4 rounded-card border border-line-soft bg-surface/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1 text-sm">
                              <strong className="text-text block">
                                {matchedHotel?.name || rc.hotel_id}
                              </strong>
                              <p className="text-text-2">
                                Old: <strong>₹{rc.old_rate ?? '—'}</strong> → Proposed:{' '}
                                <strong className="text-accent">₹{rc.new_rate}</strong>
                              </p>
                              {rc.reason && (
                                <p className="text-xs text-text-2">Reason: {rc.reason}</p>
                              )}
                              <span className="inline-block text-xs font-bold uppercase text-text-3">
                                Status: {rc.status}
                              </span>
                            </div>
                            {rc.status === 'pending' && (
                              <div className="flex gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleResolveRateChange(rc.id, 'approve')}
                                  className="min-h-[44px] px-4 rounded-btn bg-accent text-white text-xs font-semibold cursor-pointer"
                                >
                                  Approve &amp; Apply
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResolveRateChange(rc.id, 'reject')}
                                  className="min-h-[44px] px-4 rounded-btn border border-line bg-white text-danger text-xs font-semibold cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* MISSING CHECKLIST FOR SELECTED HOTEL */}
              {activeHotel && activeTab !== 'rate_changes' && (
                <div className="rounded-card border border-notice-line bg-notice-bg p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-[#44350B] flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      <span>
                        Missing or Unconfirmed Checklist ({activeHotel.missingChecklist.length})
                      </span>
                    </h3>
                    {activeHotel.status === 'approved' && (
                      <Link
                        to={`/hotels/${activeHotel.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs font-bold text-accent underline"
                      >
                        <span>View Public Page</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                  {activeHotel.missingChecklist.length === 0 ? (
                    <p className="text-xs text-accent font-semibold">
                      ✓ All required fields, tax, validity dates, private contacts, and photos are verified.
                    </p>
                  ) : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#5B4710]">
                      {activeHotel.missingChecklist.map((item, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span>•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* TAB: DETAILS + PRIVATE DETAILS */}
              {(activeTab === 'details' || activeTab === 'rates') && (
                <form onSubmit={handleSaveHotel} className="space-y-6">
                  {activeTab === 'details' && (
                    <div className="rounded-card border border-line-soft bg-white p-6 space-y-6">
                      <h2 className="text-xl font-bold text-text">
                        {isCreating ? 'Create New Hotel' : `Edit: ${activeHotel?.name || ''}`}
                      </h2>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-text mb-1">Hotel Name *</label>
                          <input
                            type="text"
                            required
                            value={formName}
                            onChange={e => setFormName(e.target.value)}
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-text mb-1">Slug *</label>
                          <input
                            type="text"
                            value={formSlug}
                            onChange={e => setFormSlug(e.target.value)}
                            placeholder="auto-generated-from-name"
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-text mb-1">Destination *</label>
                          <input
                            type="text"
                            required
                            value={formDestination}
                            onChange={e => setFormDestination(e.target.value.toLowerCase())}
                            placeholder="manali / shimla"
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-text mb-1">Property Type</label>
                          <select
                            value={formPropertyType}
                            onChange={e => setFormPropertyType(e.target.value as any)}
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          >
                            <option value="hotel">Hotel</option>
                            <option value="homestay">Homestay</option>
                            <option value="resort">Resort</option>
                            <option value="camp">Camp</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-text mb-1">Area / Locality</label>
                          <input
                            type="text"
                            value={formArea}
                            onChange={e => setFormArea(e.target.value)}
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-text mb-1">Location Note</label>
                          <input
                            type="text"
                            value={formLocationNote}
                            onChange={e => setFormLocationNote(e.target.value)}
                            placeholder="e.g. 12 km from Mall Road"
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-text mb-1">Full Address</label>
                        <input
                          type="text"
                          value={formAddress}
                          onChange={e => setFormAddress(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                        />
                      </div>

                      {/* Verification & Star Claim */}
                      <div className="p-4 rounded-card bg-surface border border-line-soft space-y-4">
                        <h3 className="text-sm font-bold text-text flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-accent" />
                          <span>Verification Flags (Shown Publicly ONLY When Checked)</span>
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                          <div>
                            <label className="block text-xs font-bold text-text mb-1">Hotel Star Claim</label>
                            <input
                              type="text"
                              value={formStarClaim}
                              onChange={e => setFormStarClaim(e.target.value)}
                              placeholder="e.g. 3 Star"
                              className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                            />
                          </div>
                          <label className="flex items-center gap-2.5 text-sm font-semibold text-text cursor-pointer min-h-[44px]">
                            <input
                              type="checkbox"
                              checked={formStarVerified}
                              onChange={e => setFormStarVerified(e.target.checked)}
                              className="w-5 h-5 accent-accent"
                            />
                            <span>Star Rating Verified</span>
                          </label>
                          <label className="flex items-center gap-2.5 text-sm font-semibold text-text cursor-pointer min-h-[44px]">
                            <input
                              type="checkbox"
                              checked={formVerifiedTeam}
                              onChange={e => setFormVerifiedTeam(e.target.checked)}
                              className="w-5 h-5 accent-accent"
                            />
                            <span>Visited by Our Team</span>
                          </label>
                        </div>
                        {formVerifiedTeam && (
                          <div className="max-w-xs">
                            <label className="block text-xs font-bold text-text mb-1">Verified Date</label>
                            <input
                              type="date"
                              value={formVerifiedOn}
                              onChange={e => setFormVerifiedOn(e.target.value)}
                              className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                            />
                          </div>
                        )}
                      </div>

                      {/* Confirmed Amenities */}
                      <div className="space-y-2">
                        <span className="block text-xs font-bold text-text uppercase tracking-wider">
                          Confirmed Amenities (Check only verified features)
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {AMENITY_OPTIONS.map(opt => (
                            <label
                              key={opt.id}
                              className="flex items-center gap-2 p-2.5 rounded-input border border-line-soft bg-surface/50 text-xs font-medium cursor-pointer min-h-[44px]"
                            >
                              <input
                                type="checkbox"
                                checked={formAmenities.includes(opt.id)}
                                onChange={e =>
                                  setFormAmenities(prev =>
                                    e.target.checked
                                      ? [...prev, opt.id]
                                      : prev.filter(x => x !== opt.id)
                                  )
                                }
                                className="w-4 h-4 accent-accent"
                              />
                              <span>{opt.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Meal Plans & Timings */}
                      <div className="space-y-3 pt-2 border-t border-line-soft">
                        <span className="block text-xs font-bold text-text uppercase tracking-wider">
                          Meal Plans &amp; Timings
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-text mb-1">Hotel Meal Wording</label>
                            <input
                              type="text"
                              value={formMealLabel}
                              onChange={e => setFormMealLabel(e.target.value)}
                              placeholder="e.g. Breakfast - Dinner"
                              className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-text mb-1">Timings Note (`applies_to`)</label>
                            <input
                              type="text"
                              value={formTimingsApplyNote}
                              onChange={e => setFormTimingsApplyNote(e.target.value)}
                              placeholder="e.g. Confirmed with hotel"
                              className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-3">
                          {MEAL_PLAN_OPTIONS.map(mp => (
                            <label key={mp.id} className="flex items-center gap-2 text-xs font-medium cursor-pointer min-h-[36px]">
                              <input
                                type="checkbox"
                                checked={formMealPlans.includes(mp.id)}
                                onChange={e =>
                                  setFormMealPlans(prev =>
                                    e.target.checked ? [...prev, mp.id] : prev.filter(x => x !== mp.id)
                                  )
                                }
                                className="w-4 h-4 accent-accent"
                              />
                              <span>{mp.label}</span>
                            </label>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="text"
                            value={formBreakfastTime}
                            onChange={e => setFormBreakfastTime(e.target.value)}
                            placeholder="Breakfast (07:30-09:30)"
                            className="min-h-[44px] px-3 rounded-input border border-line text-sm"
                          />
                          <input
                            type="text"
                            value={formDinnerTime}
                            onChange={e => setFormDinnerTime(e.target.value)}
                            placeholder="Dinner (20:00-22:00)"
                            className="min-h-[44px] px-3 rounded-input border border-line text-sm"
                          />
                          <input
                            type="text"
                            value={formKitchenTime}
                            onChange={e => setFormKitchenTime(e.target.value)}
                            placeholder="Kitchen (07:30-22:00)"
                            className="min-h-[44px] px-3 rounded-input border border-line text-sm"
                          />
                        </div>
                      </div>

                      {/* Honest Guest Notes */}
                      <div>
                        <label className="block text-xs font-bold text-text mb-1">
                          Honest Guest Notes (one per line)
                        </label>
                        <textarea
                          rows={3}
                          value={formNotesText}
                          onChange={e => setFormNotesText(e.target.value)}
                          placeholder="Steep approach climb, check-in 12 PM / check-out 11 AM, couple-friendly with valid Govt ID..."
                          className="w-full p-3 rounded-input border border-line text-sm"
                        />
                      </div>

                      {/* Private Details Section */}
                      <div className="p-4 rounded-card bg-surface border border-line space-y-3">
                        <h3 className="text-sm font-bold text-text">
                          Private Owner Contacts &amp; Registration (Never Public)
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={formPrivOwnerName}
                            onChange={e => setFormPrivOwnerName(e.target.value)}
                            placeholder="Owner / Manager Name"
                            className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                          <input
                            type="text"
                            value={formPrivPhone}
                            onChange={e => setFormPrivPhone(e.target.value)}
                            placeholder="Owner Phone"
                            className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                          <input
                            type="text"
                            value={formPrivWhatsapp}
                            onChange={e => setFormPrivWhatsapp(e.target.value)}
                            placeholder="Owner WhatsApp"
                            className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                          <input
                            type="email"
                            value={formPrivEmail}
                            onChange={e => setFormPrivEmail(e.target.value)}
                            placeholder="Owner Email"
                            className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                          <input
                            type="text"
                            value={formPrivGst}
                            onChange={e => setFormPrivGst(e.target.value)}
                            placeholder="GSTIN (Optional)"
                            className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                          <input
                            type="text"
                            value={formPrivReg}
                            onChange={e => setFormPrivReg(e.target.value)}
                            placeholder="HP / Tourism Reg Certificate No."
                            className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={formPrivNotes}
                          onChange={e => setFormPrivNotes(e.target.value)}
                          placeholder="Internal verification notes..."
                          className="w-full p-3 rounded-input border border-line text-sm bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {/* TAB: SUPPLIER RATES */}
                  {activeTab === 'rates' && (
                    <div className="rounded-card border border-line-soft bg-white p-6 space-y-4">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <h2 className="text-xl font-bold text-text">Supplier Rates Table (Private)</h2>
                          <p className="text-xs text-text-2">
                            Read strictly server-side by `/api/hotel-price`. Never returned to public views.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setFormRates(prev => [
                              ...prev,
                              {
                                occupancy_label: '1 Room - 2 Persons',
                                rooms: 1,
                                persons: 2,
                                rate_per_person: '',
                                basis: 'per_person_per_night',
                                basis_confirmed: false,
                                includes_tax: null,
                                season: 'standard',
                                valid_from: '',
                                valid_to: '',
                              },
                            ])
                          }
                          className="min-h-[44px] px-3.5 rounded-btn border border-line text-xs font-bold cursor-pointer"
                        >
                          + Add Rate Row
                        </button>
                      </div>

                      <div className="space-y-4">
                        {formRates.map((row, idx) => (
                          <div key={idx} className="p-4 rounded-card border border-line-soft bg-surface/40 space-y-3">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <div>
                                <label className="block text-xs font-semibold mb-1">Label</label>
                                <input
                                  type="text"
                                  value={row.occupancy_label}
                                  onChange={e => {
                                    const next = [...formRates];
                                    next[idx].occupancy_label = e.target.value;
                                    setFormRates(next);
                                  }}
                                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold mb-1">Persons / Room</label>
                                <input
                                  type="number"
                                  min={1}
                                  value={row.persons}
                                  onChange={e => {
                                    const next = [...formRates];
                                    next[idx].persons = Number(e.target.value);
                                    setFormRates(next);
                                  }}
                                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold mb-1">Rate / Person (₹)</label>
                                <input
                                  type="number"
                                  min={1}
                                  value={row.rate_per_person}
                                  onChange={e => {
                                    const next = [...formRates];
                                    next[idx].rate_per_person = e.target.value;
                                    setFormRates(next);
                                  }}
                                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold mb-1">Season</label>
                                <select
                                  value={row.season}
                                  onChange={e => {
                                    const next = [...formRates];
                                    next[idx].season = e.target.value;
                                    setFormRates(next);
                                  }}
                                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                                >
                                  <option value="standard">standard</option>
                                  <option value="peak">peak</option>
                                  <option value="off">off</option>
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                              <div>
                                <label className="block text-xs font-semibold mb-1">Valid From</label>
                                <input
                                  type="date"
                                  value={row.valid_from}
                                  onChange={e => {
                                    const next = [...formRates];
                                    next[idx].valid_from = e.target.value;
                                    setFormRates(next);
                                  }}
                                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold mb-1">Valid To</label>
                                <input
                                  type="date"
                                  value={row.valid_to}
                                  onChange={e => {
                                    const next = [...formRates];
                                    next[idx].valid_to = e.target.value;
                                    setFormRates(next);
                                  }}
                                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold mb-1">Tax Status</label>
                                <select
                                  value={row.includes_tax === null ? 'unknown' : row.includes_tax ? 'yes' : 'no'}
                                  onChange={e => {
                                    const next = [...formRates];
                                    next[idx].includes_tax =
                                      e.target.value === 'unknown' ? null : e.target.value === 'yes';
                                    setFormRates(next);
                                  }}
                                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                                >
                                  <option value="unknown">Unknown</option>
                                  <option value="yes">Tax Included</option>
                                  <option value="no">Tax Extra</option>
                                </select>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={row.basis_confirmed}
                                  onChange={e => {
                                    const next = [...formRates];
                                    next[idx].basis_confirmed = e.target.checked;
                                    setFormRates(next);
                                  }}
                                  className="w-4 h-4 accent-accent"
                                />
                                <span>Basis Confirmed (per person per night)</span>
                              </label>

                              <button
                                type="button"
                                onClick={() => setFormRates(prev => prev.filter((_, i) => i !== idx))}
                                className="text-xs font-semibold text-danger underline cursor-pointer"
                              >
                                Remove row
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <button type="submit" className="btn btn-primary w-full">
                    <Save className="w-4 h-4" />
                    <span>{isCreating ? 'Create Hotel Draft' : 'Save Hotel Details & Rates'}</span>
                  </button>
                </form>
              )}

              {/* TAB: PHOTOS & MODERATION */}
              {activeTab === 'photos' && activeHotel && (
                <div className="rounded-card border border-line-soft bg-white p-6 space-y-6">
                  <h2 className="text-xl font-bold text-text">
                    Photos for {activeHotel.name} (Private Bucket + Signed URLs)
                  </h2>

                  <div className="p-4 rounded-card bg-surface border border-line-soft space-y-4">
                    <h3 className="text-sm font-bold text-text flex items-center gap-2">
                      <Upload className="w-4 h-4 text-accent" />
                      <span>Upload Photo (EXIF GPS stripped automatically)</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={uploadCategory}
                        onChange={e => setUploadCategory(e.target.value)}
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                      >
                        {IMAGE_CATEGORIES.map(c => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <select
                        value={uploadSource}
                        onChange={e => setUploadSource(e.target.value as any)}
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                      >
                        <option value="aadiyatra-team">Source: AadiYatra Team</option>
                        <option value="hotel-provided">Source: Hotel Provided</option>
                      </select>
                      <input
                        type="date"
                        value={uploadTakenOn}
                        onChange={e => setUploadTakenOn(e.target.value)}
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={uploadCaption}
                        onChange={e => setUploadCaption(e.target.value)}
                        placeholder="Caption (e.g. Valley facing Deluxe Room)"
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                      />
                      <input
                        type="text"
                        value={uploadAltText}
                        onChange={e => setUploadAltText(e.target.value)}
                        placeholder="Accessible alt text"
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={uploadAutoApprove}
                          onChange={e => setUploadAutoApprove(e.target.checked)}
                          className="w-4 h-4 accent-accent"
                        />
                        <span>Approve photo immediately</span>
                      </label>

                      <label className="btn btn-primary min-h-[44px] h-[44px] px-4 text-sm cursor-pointer">
                        <span>{uploadingPhoto ? 'Uploading & Stripping EXIF...' : 'Select Photo (JPEG/PNG/WebP)'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={uploadingPhoto}
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  {activeHotel.images.length === 0 ? (
                    <p className="text-sm text-text-2">No photos uploaded yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {activeHotel.images.map((img, idx) => (
                        <div key={img.id} className="p-3 rounded-card border border-line-soft space-y-2.5">
                          <div className="aspect-[4/3] rounded-input overflow-hidden bg-surface">
                            {img.signed_url ? (
                              <img
                                src={img.signed_url}
                                alt={img.alt_text || img.category}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-text-3">
                                Signed URL unavailable
                              </div>
                            )}
                          </div>
                          <div className="text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <strong className="uppercase">{img.category} · {img.source}</strong>
                              <span
                                className={`px-2 py-0.5 rounded-pill font-bold uppercase ${img.status === 'approved'
                                    ? 'bg-accent-soft text-accent'
                                    : img.status === 'rejected'
                                      ? 'bg-notice-bg text-danger'
                                      : 'bg-surface text-text-2'
                                  }`}
                              >
                                {img.status}
                              </span>
                            </div>
                            <p className="text-text-2 truncate">{img.caption || 'No caption'}</p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => handleMoveImage(idx, -1)}
                                disabled={idx === 0}
                                aria-label="Move photo up"
                                className="p-2 rounded border border-line-soft disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveImage(idx, 1)}
                                disabled={idx === activeHotel.images.length - 1}
                                aria-label="Move photo down"
                                className="p-2 rounded border border-line-soft disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleModerateImage(img.id, 'approved')}
                                className="px-3 py-1.5 rounded-btn bg-accent text-white text-xs font-semibold cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleModerateImage(img.id, 'rejected')}
                                className="px-3 py-1.5 rounded-btn border border-line text-danger text-xs font-semibold cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: REVIEW & PENDING CHANGES DIFF */}
              {activeTab === 'review' && activeHotel && (
                <div className="space-y-6">
                  <div className="rounded-card border border-line-soft bg-white p-6 space-y-4">
                    <h2 className="text-xl font-bold text-text">
                      Publication Review ({activeHotel.status.replace('_', ' ')})
                    </h2>

                    {activeHotel.review_note && (
                      <div className="p-3 rounded-input bg-surface border border-line-soft text-xs text-text-2">
                        <strong>Last Internal Review Note:</strong> {activeHotel.review_note}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-text mb-1">
                        Rejection / Suspension Reason (Required when rejecting)
                      </label>
                      <textarea
                        rows={2}
                        value={rejectReason}
                        onChange={e => setRejectReason(e.target.value)}
                        placeholder="State what the hotel needs to fix or why it is suspended..."
                        className="w-full p-3 rounded-input border border-line text-sm"
                      />
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => handleReviewAction('approve')}
                        className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve Hotel (Publish Live)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReviewAction('reject')}
                        className="min-h-[44px] px-5 rounded-btn border border-danger text-danger bg-white hover:bg-notice-bg text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject With Reason</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReviewAction('suspend')}
                        className="min-h-[44px] px-5 rounded-btn border border-line bg-surface text-text text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <PauseCircle className="w-4 h-4" />
                        <span>Suspend Listing</span>
                      </button>
                    </div>
                  </div>

                  {/* Pending Changes Side-by-Side Diff Viewer */}
                  <div className="rounded-card border border-line-soft bg-white p-6 space-y-4">
                    <h2 className="text-xl font-bold text-text">Owner Pending Changes Diff</h2>
                    {!activeHotel.pending_changes ? (
                      <p className="text-sm text-text-2">
                        No pending changes waiting for review on this hotel.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-input bg-surface border border-line-soft">
                            <strong className="block text-text-2 uppercase mb-2">Current Live Values</strong>
                            <pre className="whitespace-pre-wrap break-words text-text">
                              {JSON.stringify(
                                Object.fromEntries(
                                  Object.keys(activeHotel.pending_changes).map(k => [
                                    k,
                                    (activeHotel as any)[k],
                                  ])
                                ),
                                null,
                                2
                              )}
                            </pre>
                          </div>
                          <div className="p-3 rounded-input bg-accent-soft/50 border border-accent/25">
                            <strong className="block text-accent uppercase mb-2">Proposed Pending Changes</strong>
                            <pre className="whitespace-pre-wrap break-words text-text">
                              {JSON.stringify(activeHotel.pending_changes, null, 2)}
                            </pre>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => handleResolvePendingChanges('apply')}
                            className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm"
                          >
                            Apply Changes Live
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolvePendingChanges('reject')}
                            className="min-h-[44px] px-5 rounded-btn border border-danger text-danger bg-white text-sm font-semibold cursor-pointer"
                          >
                            Reject Pending Changes
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AdminHotelsPage;
