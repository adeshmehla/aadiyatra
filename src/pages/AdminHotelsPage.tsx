import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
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
  UserPlus,
  Send,
  ChevronDown,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { getBrowserSupabase, isBrowserSupabaseConfigured } from '../lib/supabase';
import { prepareBrowserImageForUpload } from '../lib/imageUpload';
import {
  ADMIN_PLAIN_DICTIONARY,
  HOTEL_STATUS_DISPLAY,
  evaluateClientHotelReadiness,
} from '../config/adminReadiness';

export type HotelSubTab = 'applications' | 'review' | 'all' | 'owners';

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

interface HotelAuditLogEntry {
  id?: number | string;
  at: string;
  actor?: string | null;
  action: string;
  entity?: string;
  diff?: Record<string, any> | null;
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
  auditLogs?: HotelAuditLogEntry[];
}

interface PartnerApplicationRow {
  id: string;
  created_at: string;
  hotel_name: string;
  destination: string;
  area: string | null;
  contact_name: string;
  phone: string;
  email: string;
  message: string | null;
  status: 'new' | 'contacted' | 'invited' | 'declined';
  notes: string | null;
  hotel_id?: string | null;
}

interface AdminHotelsPageProps {
  embeddedToken?: string | null;
  embeddedEmail?: string;
  initialSubTabHint?: { tab: HotelSubTab; seq: number };
  onDataChanged?: () => void;
}

function formatAuditAction(entry: HotelAuditLogEntry): { label: string; detail?: string } {
  const actionMap: Record<string, string> = {
    hotel_created: 'Draft property created',
    hotel_updated: 'Property details or rates updated',
    hotel_approved: 'Published Live',
    hotel_approved_override: 'Published Live using admin override reason',
    hotel_rejected: 'Requested changes from partner',
    hotel_suspended: 'Listing paused',
    pending_changes_applied: 'Owner edits approved and applied',
    pending_changes_rejected: 'Owner edits declined',
    rate_change_approved: 'Owner price change approved',
    rate_change_rejected: 'Owner price change declined',
    hotel_image_uploaded: 'Photo uploaded',
    hotel_image_moderated: 'Photo moderated',
    partner_application_invited: 'Partner invited to onboarding portal',
  };
  const label = actionMap[entry.action] || entry.action.replace(/_/g, ' ');
  let detail: string | undefined;
  if (entry.diff?.overrideReason) detail = `Override reason: ${entry.diff.overrideReason}`;
  else if (entry.diff?.reason) detail = `Reason: ${entry.diff.reason}`;
  else if (entry.diff?.old !== undefined && entry.diff?.new !== undefined) {
    detail = `Rate ₹${entry.diff.old} → ₹${entry.diff.new}`;
  }
  return { label, detail };
}

function scrollToField(fieldId: string) {
  const el = document.getElementById(fieldId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
      el.focus({ preventScroll: true });
    }
  }
}

export const AdminHotelsPage: React.FC<AdminHotelsPageProps> = ({
  embeddedToken = null,
  initialSubTabHint,
  onDataChanged,
}) => {
  const supabase = getBrowserSupabase();
  const browserConfigured = isBrowserSupabaseConfigured();

  const [authReady, setAuthReady] = useState(Boolean(embeddedToken));
  const [accessToken, setAccessToken] = useState<string | null>(embeddedToken || null);
  const [adminRole, setAdminRole] = useState<string | null>(embeddedToken ? 'admin' : null);

  // Dashboard data
  const [hotels, setHotels] = useState<HotelAdminRecord[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [destinations, setDestinations] = useState<string[]>([]);
  const [rateChanges, setRateChanges] = useState<any[]>([]);
  const [applicationsList, setApplicationsList] = useState<PartnerApplicationRow[]>([]);
  const [ownersList, setOwnersList] = useState<
    Array<{ id: string; email: string; full_name: string | null; hotels: Array<{ id: string; name: string; destination: string }> }>
  >([]);

  const [subTab, setSubTab] = useState<HotelSubTab>(initialSubTabHint?.tab || 'all');
  const [showFlowExplainer, setShowFlowExplainer] = useState(false);

  // Filters
  const [destFilter, setDestFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Selection / Creation
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Partner invite / creation form
  const [ownerFullName, setOwnerFullName] = useState('');
  const [ownerEmailInput, setOwnerEmailInput] = useState('');
  const [ownerPasswordInput, setOwnerPasswordInput] = useState('');
  const [ownerHotelLink, setOwnerHotelLink] = useState('');
  const [savingOwner, setSavingOwner] = useState(false);
  const [invitingAppId, setInvitingAppId] = useState<string | null>(null);
  const [appStatusSavingId, setAppStatusSavingId] = useState<string | null>(null);

  // Hotel edit form state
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
  const [uploadSource, setUploadSource] = useState<'aadiyatra-team' | 'hotel-provided'>('aadiyatra-team');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadAltText, setUploadAltText] = useState('');
  const [uploadTakenOn, setUploadTakenOn] = useState('');
  const [uploadAutoApprove, setUploadAutoApprove] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [queuedCreatePhotos, setQueuedCreatePhotos] = useState<
    Array<{ id: string; name: string; base64Data: string; category: string }>
  >([]);

  // Review & Override state
  const [rejectReason, setRejectReason] = useState('');
  const [showOverrideBox, setShowOverrideBox] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubTabHint?.tab) {
      setSubTab(initialSubTabHint.tab);
      setIsCreating(false);
    }
  }, [initialSubTabHint?.seq, initialSubTabHint?.tab]);

  useEffect(() => {
    if (embeddedToken) {
      setAccessToken(embeddedToken);
      setAdminRole('admin');
      setAuthReady(true);
    }
  }, [embeddedToken]);

  const syncSession = useCallback(async () => {
    if (embeddedToken) return;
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

    const verifyRes = await fetch('/api/admin/hotels/session', {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: 'no-store',
    }).catch(() => null);
    const verifyData = await verifyRes?.json().catch(() => ({}));
    if (verifyRes?.ok && verifyData?.role === 'admin') {
      setAdminRole('admin');
      setAuthReady(true);
      return;
    }
    const { data: prof } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .maybeSingle();
    setAdminRole(prof?.role || 'customer');
    setAuthReady(true);
  }, [supabase, embeddedToken]);

  useEffect(() => {
    syncSession();
  }, [syncSession]);

  const loadHotels = useCallback(async () => {
    if (!accessToken || adminRole !== 'admin') return;
    setLoading(true);
    setLoadError(null);
    try {
      const qs = new URLSearchParams();
      if (destFilter !== 'ALL') qs.set('destination', destFilter);
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (searchQuery.trim()) qs.set('search', searchQuery.trim());

      const [res, ownersRes, appsRes] = await Promise.all([
        fetch(`/api/admin/hotels?${qs.toString()}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        }),
        fetch('/api/admin/hotels/owners', {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        }),
        fetch('/api/admin/hotels/applications', {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        }),
      ]);
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data.error || `Failed to load hotels (HTTP ${res.status}).`);
      } else {
        const list: HotelAdminRecord[] = data.hotels || [];
        setHotels(list);
        setStatusCounts(data.statusCounts || {});
        setDestinations(data.destinations || []);
        setRateChanges(data.rateChanges || []);
        if (!selectedId && !isCreating && list.length > 0) {
          setSelectedId(list[0].id);
        }
      }
      if (ownersRes.ok) {
        const ownersData = await ownersRes.json().catch(() => ({}));
        setOwnersList(ownersData.owners || []);
      }
      if (appsRes.ok) {
        const appsData = await appsRes.json().catch(() => ({}));
        setApplicationsList(appsData.applications || []);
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

  const refreshAll = async () => {
    await loadHotels();
    onDataChanged?.();
  };

  const activeHotel = isCreating ? null : hotels.find(h => h.id === selectedId) || null;

  useEffect(() => {
    if (isCreating || !activeHotel) return;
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
    setShowOverrideBox(false);
    setOverrideReason('');
  }, [activeHotel, isCreating]);

  const startNewHotel = () => {
    setSubTab('all');
    setIsCreating(true);
    setSelectedId(null);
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
    setUploadFeedback(null);
  };

  const handleQueueCreatePhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadFeedback(null);
    for (const file of files.slice(0, 8)) {
      try {
        const base64Data = await prepareBrowserImageForUpload(file);
        setQueuedCreatePhotos(prev => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            base64Data,
            category: uploadCategory,
          },
        ]);
      } catch (err: any) {
        setUploadFeedback({ type: 'err', text: err?.message || `Could not read ${file.name}` });
      }
    }
    e.target.value = '';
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

      const savedHotelId = data.hotel?.id || activeHotel?.id;
      let uploadedCount = 0;
      if (isCreating && savedHotelId && queuedCreatePhotos.length > 0) {
        for (const item of queuedCreatePhotos) {
          const upRes = await fetch(`/api/admin/hotels/${savedHotelId}/images`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              base64Data: item.base64Data,
              category: item.category,
              caption: item.name.replace(/\.[^.]+$/, ''),
              alt_text: `${formName} ${item.category}`,
              source: uploadSource,
              autoApprove: uploadAutoApprove,
            }),
          });
          if (upRes.ok) uploadedCount += 1;
        }
        setQueuedCreatePhotos([]);
      }

      setSaveMessage(
        isCreating
          ? `Hotel draft created${uploadedCount > 0 ? ` with ${uploadedCount} photo(s)` : ''}.`
          : 'Hotel details and private rates saved.'
      );
      setIsCreating(false);
      if (savedHotelId) setSelectedId(savedHotelId);
      await refreshAll();
    } catch {
      setSaveError('Network error saving hotel.');
    }
  };

  const handleReviewAction = async (
    action: 'approve' | 'reject' | 'suspend',
    explicitOverrideReason?: string
  ) => {
    if (!activeHotel || !accessToken) return;
    setSaveError(null);
    setSaveMessage(null);
    if (action === 'reject' && !rejectReason.trim()) {
      setSaveError('Please write a clear message telling the partner what needs changing.');
      return;
    }

    const res = await fetch(`/api/admin/hotels/${activeHotel.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        action,
        reason: rejectReason,
        overrideReason: explicitOverrideReason || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSaveError(data.error || 'Review action failed.');
      return;
    }
    const friendlyStatus = HOTEL_STATUS_DISPLAY[data.status]?.label || data.status;
    setSaveMessage(`Hotel updated to "${friendlyStatus}".`);
    setShowOverrideBox(false);
    setOverrideReason('');
    await refreshAll();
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
      setSaveError(data.error || 'Failed to resolve owner edits.');
      return;
    }
    setSaveMessage(
      decision === 'apply' ? 'Owner edits approved and applied live.' : 'Owner edits declined.'
    );
    await refreshAll();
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
      setSaveError(data.error || 'Failed to process price request.');
      return;
    }
    setSaveMessage(
      decision === 'approve' ? 'Price change approved & applied.' : 'Price change declined.'
    );
    await refreshAll();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !activeHotel || !accessToken) return;
    setSaveError(null);
    setSaveMessage(null);
    setUploadFeedback(null);
    setUploadingPhoto(true);
    let successCount = 0;
    let lastError: string | null = null;
    try {
      for (const file of files.slice(0, 8)) {
        try {
          const base64Data = await prepareBrowserImageForUpload(file);
          const res = await fetch(`/api/admin/hotels/${activeHotel.id}/images`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              base64Data,
              category: uploadCategory,
              caption: uploadCaption || file.name.replace(/\.[^.]+$/, ''),
              alt_text: uploadAltText || `${activeHotel.name} ${uploadCategory}`,
              source: uploadSource,
              taken_on: uploadTakenOn || null,
              autoApprove: uploadAutoApprove,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) lastError = data.error || `Photo upload failed (HTTP ${res.status}).`;
          else successCount += 1;
        } catch (fileErr: any) {
          lastError = fileErr?.message || `Failed to prepare ${file.name}.`;
        }
      }
      if (successCount > 0) {
        setUploadCaption('');
        setUploadAltText('');
        const okMsg = `${successCount} photo(s) uploaded with GPS metadata removed.`;
        setSaveMessage(okMsg);
        setUploadFeedback({ type: 'ok', text: okMsg });
        await refreshAll();
      }
      if (lastError) {
        setSaveError(lastError);
        setUploadFeedback({ type: 'err', text: lastError });
      }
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
      setSaveMessage(`Photo marked ${status === 'approved' ? 'approved' : 'declined'}.`);
      await refreshAll();
    }
  };

  const handleMoveImage = async (idx: number, dir: -1 | 1) => {
    if (!activeHotel || !accessToken) return;
    const imgs = [...activeHotel.images];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= imgs.length) return;
    const [moved] = imgs.splice(idx, 1);
    imgs.splice(targetIdx, 0, moved);
    const res = await fetch(`/api/admin/hotels/${activeHotel.id}/images/reorder`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ orderedIds: imgs.map(i => i.id) }),
    });
    if (res.ok) await refreshAll();
  };

  const handleCreateOwnerAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setSaveError(null);
    setSaveMessage(null);
    setSavingOwner(true);
    try {
      const res = await fetch('/api/admin/hotels/owners', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          fullName: ownerFullName,
          email: ownerEmailInput,
          password: ownerPasswordInput,
          hotelId: ownerHotelLink || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(data.error || 'Could not create partner login.');
        return;
      }
      setSaveMessage(`Partner login ready for ${data.owner?.email} at /partner.`);
      setOwnerFullName('');
      setOwnerEmailInput('');
      setOwnerPasswordInput('');
      setOwnerHotelLink('');
      await refreshAll();
    } catch {
      setSaveError('Network error creating partner login.');
    } finally {
      setSavingOwner(false);
    }
  };

  const handleInviteApplication = async (applicationId: string) => {
    if (!accessToken) return;
    setSaveError(null);
    setSaveMessage(null);
    setInvitingAppId(applicationId);
    try {
      const res = await fetch(`/api/admin/hotels/applications/${applicationId}/invite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(data.error || 'Could not invite hotel partner.');
        return;
      }
      setSaveMessage(data.message || 'Partner invite sent and draft property created.');
      await refreshAll();
    } catch {
      setSaveError('Network error inviting partner.');
    } finally {
      setInvitingAppId(null);
    }
  };

  const handleUpdateApplicationStatus = async (
    applicationId: string,
    status: 'contacted' | 'declined' | 'new'
  ) => {
    if (!accessToken) return;
    setSaveError(null);
    setSaveMessage(null);
    setAppStatusSavingId(applicationId);
    try {
      const res = await fetch(`/api/admin/hotels/applications/${applicationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(data.error || 'Could not update application status.');
        return;
      }
      setSaveMessage(`Application marked ${status}.`);
      await refreshAll();
    } catch {
      setSaveError('Network error updating application.');
    } finally {
      setAppStatusSavingId(null);
    }
  };

  if (!authReady) {
    return <p className="text-sm text-text-2 py-8">Loading hotel management console...</p>;
  }

  if (!browserConfigured || !accessToken || adminRole !== 'admin') {
    return (
      <div className="rounded-card border border-line bg-white p-8 max-w-md mx-auto text-center space-y-4">
        <div className="flex items-center justify-center gap-2 text-danger font-bold">
          <Lock className="w-5 h-5" />
          <span>Administrator Sign-In Required</span>
        </div>
        <p className="text-sm text-text-2">
          Sign in on the unified login page with your administrator account to manage hotel properties.
        </p>
        <Link to="/login?redirect=/admin/hotels" className="btn btn-primary w-full">
          Go to Sign In
        </Link>
      </div>
    );
  }

  const newApplicationsCount = applicationsList.filter(a => a.status === 'new').length;
  const pendingRateChanges = rateChanges.filter(rc => rc.status === 'pending');
  const reviewQueueHotels = hotels.filter(
    h => h.status === 'pending_review' || Boolean(h.pending_changes)
  );
  const reviewQueueCount = reviewQueueHotels.length + pendingRateChanges.length;

  const activeReadiness = activeHotel
    ? evaluateClientHotelReadiness(
        activeHotel,
        activeHotel.rates || [],
        activeHotel.privateDetails,
        activeHotel.images || []
      )
    : null;

  const activeHotelStatusMeta = activeHotel
    ? HOTEL_STATUS_DISPLAY[activeHotel.status] || HOTEL_STATUS_DISPLAY.draft
    : HOTEL_STATUS_DISPLAY.draft;

  const activeHotelRateRequests = activeHotel
    ? rateChanges.filter(rc => rc.hotel_id === activeHotel.id)
    : [];

  // Timeline stage computation
  const timelineStages = activeHotel
    ? [
        { label: 'Applied', done: true, active: false },
        {
          label: 'Details filled',
          done:
            Boolean(activeHotel.area) &&
            (activeHotel.rates?.length > 0 || activeHotel.images?.length > 0),
          active: activeHotel.status === 'draft' || activeHotel.status === 'rejected',
        },
        {
          label: 'Waiting for review',
          done: activeHotel.status === 'approved' && !activeHotel.pending_changes,
          active: activeHotel.status === 'pending_review' || Boolean(activeHotel.pending_changes),
        },
        {
          label: 'Live',
          done: activeHotel.status === 'approved',
          active: activeHotel.status === 'approved',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Purpose bar & single primary CTA + Collapsible flow guide */}
      <div className="rounded-card border border-line-soft bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-text-2">
              <strong className="text-text">What this page is for:</strong> Onboard partner stays, complete their readiness checklist, approve them to go live in packages, and manage partner accounts.
            </p>
            <p className="text-xs text-accent font-semibold mt-1">
              Next action:{' '}
              {newApplicationsCount > 0
                ? `Review ${newApplicationsCount} new partner application(s).`
                : reviewQueueCount > 0
                ? `Process ${reviewQueueCount} item(s) waiting in the Review queue.`
                : 'Select a property below to update photos, rates, or readiness details.'}
            </p>
          </div>
          <button
            type="button"
            onClick={startNewHotel}
            className="btn btn-primary min-h-[44px] h-[44px] px-4 text-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Hotel</span>
          </button>
        </div>

        {/* Collapsible explainer: How hotels get into packages */}
        <div className="border-t border-line-soft pt-3">
          <button
            type="button"
            onClick={() => setShowFlowExplainer(prev => !prev)}
            className="text-xs font-bold text-accent inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>How hotels get into packages</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showFlowExplainer ? 'rotate-180' : ''}`}
            />
          </button>

          {showFlowExplainer && (
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
              {[
                { step: '1. Application', desc: 'Owner applies on /partners without login.' },
                { step: '2. Invite', desc: 'You review and send their /partner setup link.' },
                { step: '3. Owner fills details', desc: 'Owner completes photos, rooms, and rates.' },
                { step: '4. You review', desc: 'You check readiness and click Approve & publish.' },
                { step: '5. Live in packages', desc: 'Approved hotels appear to customers on AadiYatra.' },
                { step: '6. Booking request', desc: 'Direct hotel booking dispatch (coming soon).' },
              ].map(item => (
                <div key={item.step} className="p-2.5 rounded-input bg-surface border border-line-soft">
                  <strong className="text-text block">{item.step}</strong>
                  <span className="text-text-2">{item.desc}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4 Sub-tabs: Applications | Review queue | All hotels | Partner accounts */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-card border border-line-soft">
        {[
          { id: 'applications', label: `Applications`, badge: newApplicationsCount },
          { id: 'review', label: `Review queue`, badge: reviewQueueCount },
          { id: 'all', label: `All hotels (${hotels.length})`, badge: 0 },
          { id: 'owners', label: `Partner accounts (${ownersList.length})`, badge: 0 },
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setSubTab(t.id as HotelSubTab);
              setIsCreating(false);
            }}
            className={`min-h-[44px] px-4 rounded-btn text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              subTab === t.id
                ? 'bg-accent text-white'
                : 'text-text-2 hover:bg-surface hover:text-text'
            }`}
          >
            <span>{t.label}</span>
            {t.badge > 0 && (
              <span
                className={`px-2 py-0.5 rounded-pill text-[11px] font-bold tabular-nums ${
                  subTab === t.id ? 'bg-white/20 text-white' : 'bg-notice-bg text-[#5B4710]'
                }`}
              >
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {loadError && (
        <div role="alert" className="p-4 rounded-card bg-notice-bg border border-notice-line text-sm text-danger">
          {loadError}
        </div>
      )}
      {saveError && (
        <div role="alert" className="p-4 rounded-card bg-notice-bg border border-notice-line text-sm text-danger font-medium">
          {saveError}
        </div>
      )}
      {saveMessage && (
        <div className="p-4 rounded-card bg-accent-soft border border-accent/25 text-sm text-accent font-medium">
          {saveMessage}
        </div>
      )}

      {/* SUB-TAB 1: APPLICATIONS */}
      {subTab === 'applications' && (
        <div className="rounded-card border border-line-soft bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-text">Partner Applications (/partners)</h2>
              <p className="text-xs text-text-2 mt-0.5">
                Next action: Call the owner to confirm availability and click &ldquo;Invite as partner&rdquo; to create their draft hotel shell.
              </p>
            </div>
            <button
              type="button"
              onClick={loadHotels}
              className="min-h-[40px] px-3.5 rounded-btn border border-line text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {applicationsList.length === 0 ? (
            <p className="text-sm text-text-2 py-4">No partner applications submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {applicationsList.map(app => (
                <div
                  key={app.id}
                  className="p-4 rounded-card border border-line-soft bg-surface/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 text-sm">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-text">{app.hotel_name}</strong>
                      <span className="text-xs font-semibold text-accent uppercase">
                        {app.destination}
                        {app.area ? ` · ${app.area}` : ''}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-pill text-[11px] font-bold uppercase ${
                          app.status === 'invited'
                            ? 'bg-accent-soft text-accent'
                            : app.status === 'declined'
                            ? 'bg-notice-bg text-danger'
                            : app.status === 'contacted'
                            ? 'bg-surface text-text border border-line'
                            : 'bg-notice-bg text-[#5B4710]'
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <p className="text-text-2 text-xs">
                      {app.contact_name} ·{' '}
                      <a href={`tel:${app.phone}`} className="underline font-semibold text-text">
                        {app.phone}
                      </a>{' '}
                      · {app.email}
                    </p>
                    {app.message && (
                      <p className="text-xs text-text-2 italic">&ldquo;{app.message}&rdquo;</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {app.status !== 'invited' && (
                      <button
                        type="button"
                        disabled={invitingAppId === app.id}
                        onClick={() => handleInviteApplication(app.id)}
                        className="min-h-[44px] px-4 rounded-btn bg-accent text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{invitingAppId === app.id ? 'Inviting...' : 'Invite as partner'}</span>
                      </button>
                    )}
                    {app.status === 'new' && (
                      <button
                        type="button"
                        disabled={appStatusSavingId === app.id}
                        onClick={() => handleUpdateApplicationStatus(app.id, 'contacted')}
                        className="min-h-[44px] px-3.5 rounded-btn border border-line bg-white text-text text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Mark contacted</span>
                      </button>
                    )}
                    {app.status !== 'declined' && app.status !== 'invited' && (
                      <button
                        type="button"
                        disabled={appStatusSavingId === app.id}
                        onClick={() => handleUpdateApplicationStatus(app.id, 'declined')}
                        className="min-h-[44px] px-3.5 rounded-btn border border-line bg-white text-danger text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        Decline
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: REVIEW QUEUE */}
      {subTab === 'review' && (
        <div className="space-y-6">
          {/* Hotels waiting for review or owner edits */}
          <div className="rounded-card border border-line-soft bg-white p-6 space-y-4">
            <h2 className="text-xl font-bold text-text">
              Properties Waiting for Review or Edits ({reviewQueueHotels.length})
            </h2>
            {reviewQueueHotels.length === 0 ? (
              <p className="text-sm text-text-2">No properties are currently waiting for review.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {reviewQueueHotels.map(h => {
                  const statusMeta = HOTEL_STATUS_DISPLAY[h.status] || HOTEL_STATUS_DISPLAY.draft;
                  return (
                    <div
                      key={h.id}
                      className="p-4 rounded-card border border-line bg-surface/50 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <strong className="text-text">{h.name}</strong>
                          <span className={`px-2 py-0.5 rounded-pill text-[11px] font-bold ${statusMeta.badgeClass}`}>
                            {statusMeta.label}
                          </span>
                          {h.pending_changes && (
                            <span className="px-2 py-0.5 rounded-pill bg-accent text-white text-[11px] font-bold">
                              Owner edits waiting
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-2">
                          {h.destination.toUpperCase()} · {h.area || 'Area missing'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(h.id);
                          setIsCreating(false);
                          setSubTab('all');
                        }}
                        className="min-h-[40px] px-3.5 rounded-btn bg-accent text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <span>Open &amp; Review</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pending Owner Price-Change Requests */}
          <div className="rounded-card border border-line-soft bg-white p-6 space-y-4">
            <h2 className="text-xl font-bold text-text">
              Price-Change Requests from Owners ({pendingRateChanges.length})
            </h2>
            {rateChanges.length === 0 ? (
              <p className="text-sm text-text-2">No price-change requests submitted yet.</p>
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
                          Current rate: <strong>₹{rc.old_rate ?? '—'}</strong> → Requested rate:{' '}
                          <strong className="text-accent">₹{rc.new_rate}</strong>
                        </p>
                        {rc.reason && (
                          <p className="text-xs text-text-2">Owner note: {rc.reason}</p>
                        )}
                        <span className="inline-block text-xs font-bold uppercase text-text-3">
                          {rc.status === 'pending' ? 'Waiting for review' : rc.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        {rc.status === 'pending' && (
                          <>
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
                              Decline
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: PARTNER ACCOUNTS (MERGED) */}
      {subTab === 'owners' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateOwnerAccount}
            className="rounded-card border border-line-soft bg-white p-6 space-y-4"
          >
            <div>
              <h2 className="text-xl font-bold text-text">Create Hotel Partner Account</h2>
              <p className="text-xs text-text-2 mt-1">
                Manually provision a partner account for <code className="px-1">/partner</code>, or invite public applicants directly from the Applications tab.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-text mb-1">Owner Name</label>
                <input
                  type="text"
                  value={ownerFullName}
                  onChange={e => setOwnerFullName(e.target.value)}
                  placeholder="e.g. Rajesh Sharma"
                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-text mb-1">Owner Email *</label>
                <input
                  type="email"
                  required
                  value={ownerEmailInput}
                  onChange={e => setOwnerEmailInput(e.target.value)}
                  placeholder="owner@example.com"
                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-text mb-1">
                  Password * (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={ownerPasswordInput}
                  onChange={e => setOwnerPasswordInput(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-text mb-1">
                  Link Existing Property (Optional)
                </label>
                <select
                  value={ownerHotelLink}
                  onChange={e => setOwnerHotelLink(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                >
                  <option value="">-- Assign hotel later --</option>
                  {hotels.map(h => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.destination})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={savingOwner}
              className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm disabled:opacity-60"
            >
              {savingOwner ? 'Saving Partner Account...' : 'Create Partner Login'}
            </button>
          </form>

          <div className="rounded-card border border-line-soft bg-white p-6 space-y-3">
            <h3 className="text-lg font-bold text-text">Registered Partner Accounts ({ownersList.length})</h3>
            {ownersList.length === 0 ? (
              <p className="text-sm text-text-2">No partner accounts created yet.</p>
            ) : (
              <div className="space-y-2.5">
                {ownersList.map(ow => (
                  <div
                    key={ow.id}
                    className="p-3.5 rounded-input bg-surface border border-line-soft flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <strong className="text-sm text-text block">{ow.email}</strong>
                      <span className="text-text-2">{ow.full_name || 'Hotel Partner'}</span>
                    </div>
                    <div className="text-right text-text-2">
                      {ow.hotels.length === 0 ? (
                        <span>No properties linked yet</span>
                      ) : (
                        <span>{ow.hotels.map(h => h.name).join(', ')}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: ALL HOTELS & SINGLE-PAGE HOTEL DETAIL */}
      {subTab === 'all' && (
        <div className="space-y-5">
          {/* Plain Status Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            {(['approved', 'pending_review', 'draft', 'rejected', 'suspended'] as const).map(st => {
              const meta = HOTEL_STATUS_DISPLAY[st];
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(statusFilter === st ? 'ALL' : st)}
                  className={`p-3 rounded-card border text-left transition-all cursor-pointer min-h-[44px] ${
                    statusFilter === st
                      ? 'border-accent bg-accent/10 ring-1 ring-accent'
                      : 'border-line-soft bg-white hover:border-line'
                  }`}
                >
                  <span className="text-text-2 font-semibold block">{meta.label}</span>
                  <strong className="text-xl font-bold text-text tabular-nums">
                    {statusCounts[st] ?? 0}
                  </strong>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT 4 COLS: Search + Hotel Cards */}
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
                    <option value="approved">Live</option>
                    <option value="pending_review">Waiting for review</option>
                    <option value="draft">Draft</option>
                    <option value="rejected">Needs changes</option>
                    <option value="suspended">Paused</option>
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
                  const meta = HOTEL_STATUS_DISPLAY[h.status] || HOTEL_STATUS_DISPLAY.draft;
                  const readiness = evaluateClientHotelReadiness(
                    h,
                    h.rates || [],
                    h.privateDetails,
                    h.images || []
                  );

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
                      className={`w-full p-4 rounded-card border text-left transition-all cursor-pointer space-y-2 ${
                        active
                          ? 'border-accent bg-white ring-2 ring-accent shadow-sh-1'
                          : 'border-line-soft bg-white hover:border-line'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-accent uppercase">
                            {h.destination} · {h.area || 'Area TBD'}
                          </span>
                          <h3 className="text-base font-bold text-text leading-snug">{h.name}</h3>
                        </div>
                        <span className={`px-2 py-0.5 rounded-pill text-[11px] font-bold shrink-0 ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {h.status === 'approved' && (
                          <span
                            className={`px-2 py-0.5 rounded-pill font-semibold border ${
                              readiness.isComplete
                                ? 'bg-accent-soft text-accent border-accent/25'
                                : 'bg-notice-bg text-[#5B4710] border-notice-line'
                            }`}
                          >
                            {readiness.liveCompletenessBadge}
                          </span>
                        )}
                        {h.pending_changes && (
                          <span className="px-2 py-0.5 rounded-pill bg-accent text-white font-semibold">
                            Owner edits waiting
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT 8 COLS: SINGLE-PAGE HOTEL DETAIL */}
            <div className="lg:col-span-8 space-y-6">
              {!isCreating && !activeHotel && (
                <div className="rounded-card border border-line-soft bg-white p-10 text-center text-sm text-text-2">
                  Select a hotel from the left list or click <strong>New Hotel</strong> to begin.
                </div>
              )}

              {/* STATUS TIMELINE AT TOP */}
              {!isCreating && activeHotel && (
                <div className="rounded-card border border-line-soft bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-bold text-text">{activeHotel.name}</h2>
                      <span className={`px-2.5 py-0.5 rounded-pill text-xs font-bold ${activeHotelStatusMeta.badgeClass}`}>
                        {activeHotelStatusMeta.label}
                      </span>
                      {activeHotel.status === 'approved' && activeReadiness && (
                        <span
                          className={`px-2.5 py-0.5 rounded-pill text-xs font-semibold border ${
                            activeReadiness.isComplete
                              ? 'bg-accent-soft text-accent border-accent/25'
                              : 'bg-notice-bg text-[#5B4710] border-notice-line'
                          }`}
                        >
                          {activeReadiness.liveCompletenessBadge}
                        </span>
                      )}
                    </div>
                    {activeHotel.status === 'approved' && (
                      <Link
                        to={`/hotels/${activeHotel.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs font-bold text-accent underline"
                      >
                        <span>View on Public Site</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>

                  {/* Timeline */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {timelineStages.map((st, idx) => (
                      <div
                        key={st.label}
                        className={`p-2.5 rounded-input border text-xs flex items-center gap-2 ${
                          st.active
                            ? 'border-accent bg-accent-soft text-accent font-bold'
                            : st.done
                            ? 'border-accent/25 bg-surface text-text font-semibold'
                            : 'border-line-soft bg-white text-text-3'
                        }`}
                      >
                        <span className="w-5 h-5 rounded-full bg-white border border-current flex items-center justify-center text-[11px] shrink-0">
                          {st.done ? '✓' : idx + 1}
                        </span>
                        <span className="truncate">{st.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 1. SUMMARY AND READINESS */}
              {!isCreating && activeHotel && activeReadiness && (
                <section id="hotel-section-summary" className="rounded-card border border-line-soft bg-white p-6 space-y-5">
                  <div>
                    <h3 className="text-lg font-bold text-text">1. Summary and readiness</h3>
                    <p className="text-xs text-text-2">
                      Check every missing requirement below or click Fix to jump straight to that field.
                    </p>
                  </div>

                  {activeHotel.review_note && (
                    <div className="p-3.5 rounded-input bg-notice-bg border border-notice-line text-xs text-[#5B4710]">
                      <strong>Message sent to partner:</strong> {activeHotel.review_note}
                    </div>
                  )}

                  {/* Grouped Checklist */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    {[
                      { title: 'Required to go live', items: activeReadiness.requiredToGoLive, tone: 'danger' },
                      { title: 'Required to show a price', items: activeReadiness.requiredToShowPrice, tone: 'warn' },
                      { title: 'Nice to have', items: activeReadiness.niceToHave, tone: 'neutral' },
                    ].map(group => (
                      <div key={group.title} className="p-4 rounded-card border border-line-soft bg-surface/50 space-y-2.5">
                        <strong className="text-sm text-text block">{group.title}</strong>
                        <ul className="space-y-2">
                          {group.items.map(item => (
                            <li key={item.id} className="flex items-start justify-between gap-2">
                              <span className={item.met ? 'text-accent font-medium' : 'text-text'}>
                                {item.met ? '✓ ' : '• '}
                                {item.label}
                              </span>
                              {!item.met && (
                                <button
                                  type="button"
                                  onClick={() => scrollToField(item.fieldId)}
                                  className="text-accent font-bold underline shrink-0 cursor-pointer"
                                >
                                  Fix
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {/* Owner edits waiting for review */}
                  {activeHotel.pending_changes && (
                    <div className="p-4 rounded-card border border-accent bg-accent-soft/40 space-y-3">
                      <strong className="text-sm text-accent block">
                        {ADMIN_PLAIN_DICTIONARY.pendingChanges} — {ADMIN_PLAIN_DICTIONARY.reviewChanges}
                      </strong>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-input bg-white border border-line-soft">
                          <span className="font-bold text-text-2 block mb-1">Before (Live)</span>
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
                        <div className="p-3 rounded-input bg-white border border-accent/40">
                          <span className="font-bold text-accent block mb-1">After (Proposed)</span>
                          <pre className="whitespace-pre-wrap break-words text-text">
                            {JSON.stringify(activeHotel.pending_changes, null, 2)}
                          </pre>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleResolvePendingChanges('apply')}
                          className="min-h-[40px] px-4 rounded-btn bg-accent text-white text-xs font-semibold cursor-pointer"
                        >
                          Approve &amp; apply edits
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolvePendingChanges('reject')}
                          className="min-h-[40px] px-4 rounded-btn border border-danger bg-white text-danger text-xs font-semibold cursor-pointer"
                        >
                          Decline edits
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Plain Review Actions */}
                  <div className="pt-3 border-t border-line-soft space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-text mb-1">
                        Message to partner (required when requesting changes or pausing)
                      </label>
                      <textarea
                        rows={2}
                        value={rejectReason}
                        onChange={e => setRejectReason(e.target.value)}
                        placeholder="Write clearly what the hotel partner should update..."
                        className="w-full p-3 rounded-input border border-line text-sm"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={!activeReadiness.canGoLive && activeHotel.status !== 'approved'}
                        onClick={() => handleReviewAction('approve')}
                        className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {activeHotel.status === 'approved'
                            ? 'Live on Website'
                            : 'Approve and publish'}
                        </span>
                      </button>

                      {!activeReadiness.canGoLive && activeHotel.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => setShowOverrideBox(prev => !prev)}
                          className="min-h-[44px] px-4 rounded-btn border border-notice-line bg-notice-bg text-[#5B4710] text-xs font-bold cursor-pointer"
                        >
                          Approve anyway...
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleReviewAction('reject')}
                        className="min-h-[44px] px-4 rounded-btn border border-danger text-danger bg-white hover:bg-notice-bg text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Request changes</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReviewAction('suspend')}
                        className="min-h-[44px] px-4 rounded-btn border border-line bg-surface text-text text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PauseCircle className="w-4 h-4" />
                        <span>Pause</span>
                      </button>
                    </div>

                    {!activeReadiness.canGoLive && activeHotel.status !== 'approved' && (
                      <p className="text-xs text-danger font-medium">
                        &ldquo;Approve and publish&rdquo; is disabled until all items in &ldquo;Required to go live&rdquo; are complete (or enter a typed reason with &ldquo;Approve anyway&rdquo;).
                      </p>
                    )}

                    {showOverrideBox && (
                      <div className="p-4 rounded-card bg-notice-bg border border-notice-line space-y-2.5">
                        <label className="block text-xs font-bold text-[#44350B]">
                          Typed reason required to Approve anyway (logged permanently in audit history) *
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="text"
                            value={overrideReason}
                            onChange={e => setOverrideReason(e.target.value)}
                            placeholder="e.g. Photos verified via WhatsApp; uploading tomorrow"
                            className="flex-1 min-w-[240px] min-h-[44px] px-3 rounded-input border border-line bg-white text-sm"
                          />
                          <button
                            type="button"
                            disabled={!overrideReason.trim()}
                            onClick={() => handleReviewAction('approve', overrideReason)}
                            className="min-h-[44px] px-4 rounded-btn bg-[#5B4710] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                          >
                            Confirm &amp; Approve anyway
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* EDITABLE SECTIONS FORM: 2. BASIC DETAILS, 3. ROOMS & RATES, 5. CONTACT, 6. VERIFICATION */}
              {(isCreating || activeHotel) && (
                <form onSubmit={handleSaveHotel} className="space-y-6">
                  {/* 2. BASIC DETAILS */}
                  <section id="hotel-section-basic" className="rounded-card border border-line-soft bg-white p-6 space-y-5">
                    <h3 className="text-lg font-bold text-text">
                      {isCreating ? 'New Hotel — Basic details' : '2. Basic details'}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-text mb-1">Hotel Name *</label>
                        <input
                          id="hotel-field-name"
                          type="text"
                          required
                          value={formName}
                          onChange={e => setFormName(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-text mb-1">URL Slug *</label>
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
                        <label className="block text-xs font-bold text-text mb-1">Area / Locality *</label>
                        <input
                          id="hotel-field-area"
                          type="text"
                          value={formArea}
                          onChange={e => setFormArea(e.target.value)}
                          placeholder="e.g. Nehru Kund, Old Manali"
                          className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-text mb-1">Distance / Location Note</label>
                        <input
                          id="hotel-field-location"
                          type="text"
                          value={formLocationNote}
                          onChange={e => setFormLocationNote(e.target.value)}
                          placeholder="e.g. 6 km from Mall Road"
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

                    {/* Amenities */}
                    <div id="hotel-field-amenities" className="space-y-2 pt-2 border-t border-line-soft">
                      <span className="block text-xs font-bold text-text uppercase tracking-wider">
                        Confirmed Amenities (Only tick confirmed facilities)
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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

                    {/* Meal Plans */}
                    <div id="hotel-field-meals" className="space-y-3 pt-2 border-t border-line-soft">
                      <span className="block text-xs font-bold text-text uppercase tracking-wider">
                        Meal Plans &amp; Timings
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-text mb-1">Meal Plan Label</label>
                          <input
                            type="text"
                            value={formMealLabel}
                            onChange={e => setFormMealLabel(e.target.value)}
                            placeholder="e.g. Breakfast & Dinner"
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-text mb-1">Timings Note</label>
                          <input
                            type="text"
                            value={formTimingsApplyNote}
                            onChange={e => setFormTimingsApplyNote(e.target.value)}
                            placeholder="e.g. Confirmed with property"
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
                        Honest Guest Notes (one per line — shown on hotel card)
                      </label>
                      <textarea
                        id="hotel-field-notes"
                        rows={3}
                        value={formNotesText}
                        onChange={e => setFormNotesText(e.target.value)}
                        placeholder="Check-in 12 PM / check-out 11 AM, steep approach road..."
                        className="w-full p-3 rounded-input border border-line text-sm"
                      />
                    </div>
                  </section>

                  {/* 3. ROOMS AND RATES (PRIVATE) */}
                  <section id="hotel-section-rates" className="rounded-card border border-line-soft bg-white p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <h3 className="text-lg font-bold text-text">
                          3. {ADMIN_PLAIN_DICTIONARY.supplierRates}
                        </h3>
                        <p className="text-xs text-text-2">
                          Used only on the server to calculate package quotes. Customers never see raw room tariffs.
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
                              <label className="block text-xs font-semibold mb-1">Occupancy</label>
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
                                <option value="standard">Standard</option>
                                <option value="peak">Peak Season</option>
                                <option value="off">Off-Peak</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                            <div>
                              <label className="block text-xs font-semibold mb-1">Rate Valid From</label>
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
                              <label className="block text-xs font-semibold mb-1">Rate Valid To</label>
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
                              <label className="block text-xs font-semibold mb-1">GST / Tax Included?</label>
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
                                <option value="unknown">Not confirmed yet</option>
                                <option value="yes">Yes, GST included</option>
                                <option value="no">No, GST extra</option>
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
                              <span>Confirmed: per person per night</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => setFormRates(prev => prev.filter((_, i) => i !== idx))}
                              className="text-xs font-semibold text-danger underline cursor-pointer"
                            >
                              Remove row
                            </button>
                          </div>

                          {/* Plain-language inline flags */}
                          {(!row.basis_confirmed || row.includes_tax === null || !row.valid_from || !row.valid_to) && (
                            <div className="p-2.5 rounded-input bg-notice-bg border border-notice-line text-[11px] text-[#5B4710] space-y-0.5">
                              {!row.basis_confirmed && <p>• {ADMIN_PLAIN_DICTIONARY.basisUnconfirmed}</p>}
                              {row.includes_tax === null && <p>• {ADMIN_PLAIN_DICTIONARY.taxUnknown}</p>}
                              {(!row.valid_from || !row.valid_to) && <p>• {ADMIN_PLAIN_DICTIONARY.datesUnset}</p>}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Inline price-change requests for this property */}
                    {activeHotelRateRequests.length > 0 && (
                      <div className="pt-3 border-t border-line-soft space-y-2">
                        <strong className="text-xs text-text block">Price-change requests for this hotel</strong>
                        {activeHotelRateRequests.map(rc => (
                          <div key={rc.id} className="p-3 rounded-input bg-surface border border-line-soft flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span>
                              ₹{rc.old_rate ?? '—'} → <strong className="text-accent">₹{rc.new_rate}</strong> ({rc.status})
                              {rc.reason ? ` · "${rc.reason}"` : ''}
                            </span>
                            {rc.status === 'pending' && (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleResolveRateChange(rc.id, 'approve')}
                                  className="px-3 py-1.5 rounded-btn bg-accent text-white font-semibold cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResolveRateChange(rc.id, 'reject')}
                                  className="px-3 py-1.5 rounded-btn border border-line text-danger font-semibold cursor-pointer"
                                >
                                  Decline
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* 4. PHOTOS (inline on Create; full moderation gallery directly below when editing) */}
                  {isCreating && (
                    <section id="hotel-section-photos" className="rounded-card border border-line-soft bg-white p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-bold text-text flex items-center gap-2">
                            <Upload className="w-4 h-4 text-accent" />
                            <span>4. Photos (Optional on create)</span>
                          </h3>
                          <p className="text-xs text-text-2 mt-0.5">
                            Compressed cleanly with location metadata stripped.
                          </p>
                        </div>
                        <label className="min-h-[44px] px-4 rounded-btn border border-line bg-surface hover:border-text text-xs font-semibold inline-flex items-center cursor-pointer">
                          <span>+ Select Photos</span>
                          <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp,image/*"
                            onChange={handleQueueCreatePhotos}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {queuedCreatePhotos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {queuedCreatePhotos.map(item => (
                            <div key={item.id} className="p-2 rounded-card border border-line-soft space-y-1.5">
                              <img src={item.base64Data} alt={item.name} className="w-full aspect-[4/3] object-cover rounded-input" />
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="truncate text-text-2">{item.name}</span>
                                <button
                                  type="button"
                                  onClick={() => setQueuedCreatePhotos(prev => prev.filter(p => p.id !== item.id))}
                                  className="text-danger font-semibold underline cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                  {/* 5. OWNER CONTACT AND DOCUMENTS (PRIVATE) */}
                  <section id="hotel-section-contact" className="rounded-card border border-line-soft bg-white p-6 space-y-3">
                    <div>
                      <h3 className="text-lg font-bold text-text">
                        5. {ADMIN_PLAIN_DICTIONARY.hotelsPrivate}
                      </h3>
                      <p className="text-xs text-text-2">
                        Private owner phone, email, and registration records. Never visible on public pages.
                      </p>
                    </div>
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
                        placeholder="Tourism Registration Certificate No."
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={formPrivNotes}
                      onChange={e => setFormPrivNotes(e.target.value)}
                      placeholder="Internal team notes..."
                      className="w-full p-3 rounded-input border border-line text-sm bg-white"
                    />
                  </section>

                  {/* 6. VERIFICATION */}
                  <section id="hotel-section-verification" className="rounded-card border border-line-soft bg-white p-6 space-y-4">
                    <h3 className="text-lg font-bold text-text flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-accent" />
                      <span>6. Verification</span>
                    </h3>
                    {formStarClaim && !formStarVerified && (
                      <p className="text-xs text-[#5B4710] bg-notice-bg border border-notice-line p-2.5 rounded-input">
                        {ADMIN_PLAIN_DICTIONARY.starClaimUnverified(formStarClaim)}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                      <div>
                        <label className="block text-xs font-bold text-text mb-1">Star Category Claimed</label>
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
                        <label className="block text-xs font-bold text-text mb-1">Visit Date</label>
                        <input
                          type="date"
                          value={formVerifiedOn}
                          onChange={e => setFormVerifiedOn(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                        />
                      </div>
                    )}
                  </section>

                  <button type="submit" className="btn btn-primary w-full">
                    <Save className="w-4 h-4" />
                    <span>{isCreating ? 'Create Hotel Draft' : 'Save Hotel Details, Rates & Contacts'}</span>
                  </button>
                </form>
              )}

              {/* 4. PHOTOS SECTION (for existing selected hotel) */}
              {!isCreating && activeHotel && (
                <section id="hotel-section-photos" className="rounded-card border border-line-soft bg-white p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-text">4. Photos</h3>
                      <p className="text-xs text-text-2">
                        {activeHotel.images.filter(i => i.status === 'approved').length} of 3 approved photos needed to go live.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-card bg-surface border border-line-soft space-y-4">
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
                        placeholder="Photo caption (e.g. Valley facing Deluxe Room)"
                        className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                      />
                      <input
                        type="text"
                        value={uploadAltText}
                        onChange={e => setUploadAltText(e.target.value)}
                        placeholder="Short description for accessibility"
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
                        <Upload className="w-4 h-4" />
                        <span>{uploadingPhoto ? 'Uploading...' : 'Select & Upload Photos'}</span>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp,image/*"
                          disabled={uploadingPhoto}
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {uploadFeedback && (
                      <div
                        className={`p-3 rounded-input border text-xs font-medium ${
                          uploadFeedback.type === 'err'
                            ? 'bg-notice-bg border-notice-line text-danger'
                            : 'bg-accent-soft border-accent/25 text-accent'
                        }`}
                      >
                        {uploadFeedback.text}
                      </div>
                    )}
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
                                Preview unavailable
                              </div>
                            )}
                          </div>
                          <div className="text-xs flex items-center justify-between">
                            <strong className="uppercase">{img.category}</strong>
                            <span
                              className={`px-2 py-0.5 rounded-pill font-bold uppercase ${
                                img.status === 'approved'
                                  ? 'bg-accent-soft text-accent'
                                  : img.status === 'rejected'
                                  ? 'bg-notice-bg text-danger'
                                  : 'bg-surface text-text-2'
                              }`}
                            >
                              {img.status}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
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
                                Decline
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* 7. HISTORY SECTION */}
              {!isCreating && activeHotel && (
                <section id="hotel-section-history" className="rounded-card border border-line-soft bg-white p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-accent" />
                    <h3 className="text-lg font-bold text-text">7. History</h3>
                  </div>
                  {!activeHotel.auditLogs || activeHotel.auditLogs.length === 0 ? (
                    <p className="text-xs text-text-2">No recorded activity events for this property yet.</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {activeHotel.auditLogs.slice(0, 20).map((entry, idx) => {
                        const fmt = formatAuditAction(entry);
                        return (
                          <li key={entry.id ?? idx} className="p-3 rounded-input bg-surface border border-line-soft flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <strong className="text-text block">{fmt.label}</strong>
                              {fmt.detail && <span className="text-text-2 block mt-0.5">{fmt.detail}</span>}
                            </div>
                            <span className="text-text-3">
                              {new Date(entry.at).toLocaleString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminHotelsPage;
