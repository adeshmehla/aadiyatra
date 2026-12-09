import React, { useState, useEffect, useCallback } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Building2,
  IndianRupee,
  Camera,
  PhoneCall,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Plus,
  Save,
  Trash2,
  Send,
  KeyRound,
} from 'lucide-react';
import { ConsoleShell } from '../components/ConsoleShell';
import { useAuth } from '../context/AuthContext';
import { prepareBrowserImageForUpload } from '../lib/imageUpload';
import { HOTEL_STATUS_LABELS } from '../config/partners';

type PartnerStep = 'basic' | 'rates' | 'photos' | 'contact' | 'submit';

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

const MEAL_PLANS = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'breakfast_or_dinner', label: 'Breakfast OR Dinner (1 meal)' },
  { id: 'lunch', label: 'Lunch' },
];

interface OwnerRateRow {
  id?: string;
  occupancy_label: string;
  rooms: number;
  persons: number;
  rate_per_person: number | string;
  basis_confirmed: boolean;
  includes_tax: boolean | null;
  season: string;
  valid_from: string;
  valid_to: string;
}

interface OwnerHotel {
  id: string;
  slug: string;
  name: string;
  destination: string;
  area: string | null;
  address: string | null;
  location_note: string | null;
  star_claim: string | null;
  property_type: 'hotel' | 'homestay' | 'resort' | 'camp';
  meal_plan_label: string | null;
  meal_plans: string[];
  meal_timings: Record<string, string> | null;
  amenities: string[];
  notes: string[];
  status: 'draft' | 'pending_review' | 'approved' | 'rejected' | 'suspended';
  review_note: string | null;
  privateDetails: {
    owner_name?: string | null;
    owner_phone?: string | null;
    owner_whatsapp?: string | null;
    owner_email?: string | null;
    gst_no?: string | null;
    registration_no?: string | null;
    notes_internal?: string | null;
  } | null;
  rates: OwnerRateRow[];
  images: Array<{
    id: string;
    category: string;
    caption: string | null;
    status: string;
    signed_url: string | null;
  }>;
}

export const PartnerDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    token: accessToken,
    isAuthReady: authReady,
    isConfigured: browserConfigured,
    updatePassword,
    logout,
  } = useAuth();
  const partnerEmail = user?.email || '';
  const partnerRole = user?.role || null;

  // Set-password helper for newly invited owners arriving via invite email link
  const [newPassword, setNewPassword] = useState('');
  const [passwordSavedMsg, setPasswordSavedMsg] = useState<string | null>(null);
  const [showPasswordBox, setShowPasswordBox] = useState(false);

  const [hotels, setHotels] = useState<OwnerHotel[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState<PartnerStep>('basic');
  const [loading, setLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Editable fields for active hotel
  const [name, setName] = useState('');
  const [destination, setDestination] = useState('manali');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [locationNote, setLocationNote] = useState('');
  const [propertyType, setPropertyType] = useState<'hotel' | 'homestay' | 'resort' | 'camp'>('hotel');
  const [starClaim, setStarClaim] = useState('');
  const [mealLabel, setMealLabel] = useState('');
  const [mealPlans, setMealPlans] = useState<string[]>([]);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [notesText, setNotesText] = useState('');
  const [rates, setRates] = useState<OwnerRateRow[]>([]);

  // Private contacts
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerWhatsapp, setOwnerWhatsapp] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [gstNo, setGstNo] = useState('');
  const [regNo, setRegNo] = useState('');
  const [internalNote, setInternalNote] = useState('');

  // Photo upload
  const [photoCat, setPhotoCat] = useState('room');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Hotel Partner Dashboard | AadiYatra';
  }, []);

  const loadOwnerHotels = useCallback(async (token: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/hotels/owner/my-hotels', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const list: OwnerHotel[] = data.hotels || [];
        setHotels(list);
        setSelectedId(prev => prev || list[0]?.id || null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (window.location.hash.includes('type=invite') || window.location.hash.includes('type=recovery')) {
      setShowPasswordBox(true);
    }
  }, []);

  useEffect(() => {
    if (accessToken && (partnerRole === 'hotel_owner' || partnerRole === 'admin')) {
      loadOwnerHotels(accessToken);
    } else {
      setHotels([]);
    }
  }, [accessToken, partnerRole, loadOwnerHotels]);

  const activeHotel = hotels.find(h => h.id === selectedId) || null;

  useEffect(() => {
    if (!activeHotel) return;
    setName(activeHotel.name || '');
    setDestination(activeHotel.destination || 'manali');
    setArea(activeHotel.area || '');
    setAddress(activeHotel.address || '');
    setLocationNote(activeHotel.location_note || '');
    setPropertyType(activeHotel.property_type || 'hotel');
    setStarClaim(activeHotel.star_claim || '');
    setMealLabel(activeHotel.meal_plan_label || '');
    setMealPlans(Array.isArray(activeHotel.meal_plans) ? activeHotel.meal_plans : []);
    setAmenities(Array.isArray(activeHotel.amenities) ? activeHotel.amenities : []);
    setNotesText((activeHotel.notes || []).join('\n'));
    setRates(
      (activeHotel.rates || []).map(r => ({
        id: r.id,
        occupancy_label: r.occupancy_label,
        rooms: r.rooms || 1,
        persons: r.persons || 2,
        rate_per_person: r.rate_per_person,
        basis_confirmed: Boolean(r.basis_confirmed),
        includes_tax: r.includes_tax ?? null,
        season: r.season || 'standard',
        valid_from: r.valid_from || '',
        valid_to: r.valid_to || '',
      }))
    );
    setOwnerName(activeHotel.privateDetails?.owner_name || '');
    setOwnerPhone(activeHotel.privateDetails?.owner_phone || '');
    setOwnerWhatsapp(activeHotel.privateDetails?.owner_whatsapp || '');
    setOwnerEmail(activeHotel.privateDetails?.owner_email || '');
    setGstNo(activeHotel.privateDetails?.gst_no || '');
    setRegNo(activeHotel.privateDetails?.registration_no || '');
    setInternalNote(activeHotel.privateDetails?.notes_internal || '');
  }, [activeHotel]);

  const handleSignOut = async () => {
    await logout();
    navigate('/login?redirect=/partner', { replace: true });
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) return;
    const res = await updatePassword(newPassword);
    if (!res.ok) {
      setSaveError(res.error || 'Could not update password.');
      return;
    }
    setPasswordSavedMsg('Password saved! You can use your email and new password anytime.');
    setNewPassword('');
    setShowPasswordBox(false);
  };

  const handleSaveProperty = async (submitForReview: boolean) => {
    if (!accessToken || !activeHotel) return;
    setSaveError(null);
    setSaveMessage(null);

    const payload = {
      name,
      destination,
      area: area || null,
      address: address || null,
      location_note: locationNote || null,
      property_type: propertyType,
      star_claim: starClaim || null,
      meal_plan_label: mealLabel || null,
      meal_plans: mealPlans,
      amenities,
      notes: notesText
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean),
      rates: rates.filter(r => Number(r.rate_per_person) > 0 && Number(r.persons) > 0),
      privateDetails: {
        owner_name: ownerName || null,
        owner_phone: ownerPhone || null,
        owner_whatsapp: ownerWhatsapp || ownerPhone || null,
        owner_email: ownerEmail || null,
        gst_no: gstNo || null,
        registration_no: regNo || null,
        notes_internal: internalNote || null,
      },
      submitForReview,
    };

    try {
      const res = await fetch(`/api/hotels/owner/my-hotels/${activeHotel.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(data.error || 'Could not save property details.');
        return;
      }
      setSaveMessage(
        submitForReview
          ? 'Submitted for AadiYatra team review!'
          : 'Draft progress saved cleanly.'
      );
      await loadOwnerHotels(accessToken);
    } catch {
      setSaveError('Network error saving property.');
    }
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !accessToken || !activeHotel) return;

    setUploadingPhoto(true);
    setPhotoFeedback(null);
    setSaveError(null);

    try {
      let uploaded = 0;
      for (const file of files.slice(0, 6 - activeHotel.images.length)) {
        const base64Data = await prepareBrowserImageForUpload(file);
        const res = await fetch(`/api/hotels/owner/my-hotels/${activeHotel.id}/images`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            base64Data,
            category: photoCat,
            caption: file.name.replace(/\.[^.]+$/, ''),
            alt_text: `${name} ${photoCat}`,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setSaveError(data.error || 'Photo upload failed.');
          break;
        }
        uploaded += 1;
      }
      if (uploaded > 0) {
        setPhotoFeedback(`${uploaded} photo(s) compressed & uploaded securely.`);
        await loadOwnerHotels(accessToken);
      }
    } catch (err: any) {
      setSaveError(err?.message || 'Could not process photo.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleDeletePhoto = async (imageId: string) => {
    if (!accessToken || !activeHotel) return;
    const res = await fetch(`/api/hotels/owner/my-hotels/${activeHotel.id}/images/${imageId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      await loadOwnerHotels(accessToken);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-surface text-text flex items-center justify-center">
        <p className="text-base text-text-2">Checking hotel partner credentials...</p>
      </div>
    );
  }

  if (!browserConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-4 text-text">
        <div className="max-w-lg w-full rounded-card border border-notice-line bg-notice-bg p-8 space-y-4">
          <h1 className="text-2xl font-bold text-[#44350B]">Partner Portal Unavailable</h1>
          <p className="text-sm text-[#5B4710]">
            Add Supabase browser configuration keys before using partner sign-in.
          </p>
          <Link to="/" className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  if (!accessToken) {
    return <Navigate to="/login?redirect=/partner" replace />;
  }

  if (!['hotel_owner', 'admin'].includes(partnerRole || '')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-4 text-text">
        <div className="max-w-md w-full rounded-card border border-line bg-white p-6 sm:p-8 shadow-sh-1 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-notice-bg text-danger flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-text">Hotel Partner Account Required</h1>
          <p className="text-sm text-text-2 leading-relaxed">
            Signed in as <strong>{partnerEmail}</strong>, which is registered as a traveller account. Apply on{' '}
            <Link to="/partners" className="text-accent font-semibold underline">/partners</Link>{' '}
            or sign in with your invited partner email.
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
              to="/partners"
              className="min-h-[44px] px-5 rounded-btn border border-line bg-surface inline-flex items-center justify-center text-sm font-semibold"
            >
              Partner Onboarding Info
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Compute 5-step readiness checks for active hotel
  const step1Done = Boolean(name.trim() && destination.trim() && area.trim() && (address.trim() || locationNote.trim()) && mealPlans.length > 0);
  const step2Done = rates.some(r => Number(r.rate_per_person) > 0 && Number(r.persons) > 0);
  const step3Done = (activeHotel?.images?.length || 0) >= 3;
  const step4Done = Boolean(ownerName.trim() && ownerPhone.trim());
  const step5Done = activeHotel?.status === 'pending_review' || activeHotel?.status === 'approved';
  const isLockedLive = activeHotel?.status === 'approved' || activeHotel?.status === 'suspended';

  const statusLabel = activeHotel ? HOTEL_STATUS_LABELS[activeHotel.status] || activeHotel.status : 'No Property';

  return (
    <ConsoleShell
      title="Hotel Partner Portal"
      subtitle="Complete your 5-step onboarding checklist to go live on AadiYatra packages."
      roleLabel="Hotel Partner"
      userEmail={partnerEmail}
      activeNavId={activeStep}
      onSelectNav={id => setActiveStep(id as PartnerStep)}
      onSignOut={handleSignOut}
      navItems={[
        { id: 'basic', label: `1. Basic details ${step1Done ? '✓' : ''}`, icon: <Building2 className="w-4 h-4" /> },
        { id: 'rates', label: `2. Rooms & rates ${step2Done ? '✓' : ''}`, icon: <IndianRupee className="w-4 h-4" /> },
        { id: 'photos', label: `3. Photos (${activeHotel?.images?.length || 0}/6)`, icon: <Camera className="w-4 h-4" /> },
        { id: 'contact', label: `4. Contact & docs ${step4Done ? '✓' : ''}`, icon: <PhoneCall className="w-4 h-4" /> },
        { id: 'submit', label: `5. Submit & status ${step5Done ? '✓' : ''}`, icon: <CheckCircle2 className="w-4 h-4" /> },
      ]}
    >
      {/* Password setup banner (shown for invite links or toggle) */}
      {(showPasswordBox || passwordSavedMsg) && (
        <div className="rounded-card border border-accent/30 bg-white p-5 shadow-xs space-y-3">
          {passwordSavedMsg ? (
            <p className="text-sm font-semibold text-accent">{passwordSavedMsg}</p>
          ) : (
            <form onSubmit={handleUpdatePassword} className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[220px]">
                <label className="block text-xs font-bold text-text mb-1 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-accent" />
                  <span>Set Your Partner Login Password (min 8 characters)</span>
                </label>
                <input
                  type="password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                />
              </div>
              <button type="submit" className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm">
                Save Password
              </button>
            </form>
          )}
        </div>
      )}

      {/* Property Switcher + Status Card */}
      {hotels.length === 0 && !loading ? (
        <div className="rounded-card border border-line bg-white p-8 text-center space-y-3">
          <h2 className="text-xl font-bold text-text">No property linked to this account yet</h2>
          <p className="text-sm text-text-2 max-w-md mx-auto">
            Apply on our onboarding page or contact AadiYatra operations so our team can link your property shell here.
          </p>
          <Link to="/partners" className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm">
            Go to Partner Application
          </Link>
        </div>
      ) : activeHotel ? (
        <>
          <div className="rounded-card border border-line-soft bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2.5 py-0.5 rounded-pill text-xs font-bold uppercase ${
                      activeHotel.status === 'approved'
                        ? 'bg-accent text-white'
                        : activeHotel.status === 'rejected'
                        ? 'bg-notice-bg text-danger border border-notice-line'
                        : 'bg-surface text-text border border-line'
                    }`}
                  >
                    Status: {statusLabel}
                  </span>
                  <span className="text-xs text-text-2 uppercase font-semibold">
                    {activeHotel.destination}{activeHotel.area ? ` · ${activeHotel.area}` : ''}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-text">{activeHotel.name}</h2>
              </div>

              {hotels.length > 1 && (
                <select
                  aria-label="Select property"
                  value={activeHotel.id}
                  onChange={e => setSelectedId(e.target.value)}
                  className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                >
                  {hotels.map(h => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({HOTEL_STATUS_LABELS[h.status] || h.status})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Admin Feedback ("Needs changes") */}
            {activeHotel.status === 'rejected' && activeHotel.review_note && (
              <div className="p-4 rounded-card bg-notice-bg border border-notice-line flex items-start gap-2.5 text-sm text-[#5B4710]">
                <AlertTriangle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold text-text">
                    Needs changes — message from AadiYatra Team:
                  </strong>
                  <p className="mt-0.5">{activeHotel.review_note}</p>
                </div>
              </div>
            )}

            {isLockedLive && (
              <div className="p-3.5 rounded-input bg-accent-soft border border-accent/25 text-xs sm:text-sm text-accent font-medium">
                This property is currently <strong>{statusLabel}</strong>. Live details and rates cannot be overwritten directly — contact AadiYatra support if you need updates.
              </div>
            )}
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

          {/* STEP 1: BASIC DETAILS */}
          {activeStep === 'basic' && (
            <div className="rounded-card border border-line-soft bg-white p-6 space-y-5 shadow-xs">
              <div>
                <h2 className="text-xl font-bold text-text">Step 1: Basic property details</h2>
                <p className="text-xs text-text-2 mt-0.5">
                  Customers see these details once your property is approved and live.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Property Name *</label>
                  <input
                    type="text"
                    disabled={isLockedLive}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Property Type</label>
                  <select
                    disabled={isLockedLive}
                    value={propertyType}
                    onChange={e => setPropertyType(e.target.value as any)}
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                  >
                    <option value="hotel">Hotel</option>
                    <option value="homestay">Homestay</option>
                    <option value="resort">Resort / Cottage</option>
                    <option value="camp">Camp</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Destination *</label>
                  <input
                    type="text"
                    disabled={isLockedLive}
                    value={destination}
                    onChange={e => setDestination(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Locality / Area *</label>
                  <input
                    type="text"
                    disabled={isLockedLive}
                    value={area}
                    onChange={e => setArea(e.target.value)}
                    placeholder="e.g. Nehru Kund"
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Distance / Landmark Note</label>
                  <input
                    type="text"
                    disabled={isLockedLive}
                    value={locationNote}
                    onChange={e => setLocationNote(e.target.value)}
                    placeholder="e.g. 4 km from Mall Road"
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Category Claim (if any)</label>
                  <input
                    type="text"
                    disabled={isLockedLive}
                    value={starClaim}
                    onChange={e => setStarClaim(e.target.value)}
                    placeholder="e.g. 3 Star"
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Full Address *</label>
                <input
                  type="text"
                  disabled={isLockedLive}
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                />
              </div>

              <div className="space-y-2 border-t border-line-soft pt-4">
                <label className="block text-xs font-bold">Meal Plans Included</label>
                <input
                  type="text"
                  disabled={isLockedLive}
                  value={mealLabel}
                  onChange={e => setMealLabel(e.target.value)}
                  placeholder="e.g. Breakfast & Dinner"
                  className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm mb-2"
                />
                <div className="flex flex-wrap gap-2">
                  {MEAL_PLANS.map(mp => {
                    const active = mealPlans.includes(mp.id);
                    return (
                      <button
                        key={mp.id}
                        type="button"
                        disabled={isLockedLive}
                        onClick={() =>
                          setMealPlans(prev =>
                            active ? prev.filter(x => x !== mp.id) : [...prev, mp.id]
                          )
                        }
                        className={`min-h-[40px] px-3 rounded-pill border text-xs font-semibold cursor-pointer ${
                          active ? 'bg-accent text-white border-accent' : 'bg-surface border-line-soft text-text-2'
                        }`}
                      >
                        {mp.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 border-t border-line-soft pt-4">
                <span className="block text-xs font-bold">Confirmed On-Site Amenities</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {AMENITY_OPTIONS.map(a => (
                    <label key={a.id} className="flex items-center gap-2 p-2.5 rounded-input border border-line-soft text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={isLockedLive}
                        checked={amenities.includes(a.id)}
                        onChange={e =>
                          setAmenities(prev =>
                            e.target.checked ? [...prev, a.id] : prev.filter(x => x !== a.id)
                          )
                        }
                        className="w-4 h-4 accent-accent"
                      />
                      <span>{a.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Guest House Rules &amp; Notes (1 per line)</label>
                <textarea
                  rows={3}
                  disabled={isLockedLive}
                  value={notesText}
                  onChange={e => setNotesText(e.target.value)}
                  placeholder="Check-in 12 PM / Check-out 11 AM..."
                  className="w-full p-3 rounded-input border border-line text-sm"
                />
              </div>

              {!isLockedLive && (
                <div className="flex flex-wrap justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSaveProperty(false)}
                    className="btn btn-secondary min-h-[44px] h-[44px] px-5 text-sm"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Draft</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep('rates')}
                    className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm"
                  >
                    Next: Rooms &amp; Rates →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: ROOMS AND RATES (CONFIDENTIAL) */}
          {activeStep === 'rates' && (
            <div className="rounded-card border border-line-soft bg-white p-6 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-text">Step 2: Rooms &amp; rates (Private)</h2>
                  <p className="text-xs text-text-2 mt-0.5">
                    Never shown to public customers. Used only by our server to price packages accurately.
                  </p>
                </div>
                {!isLockedLive && (
                  <button
                    type="button"
                    onClick={() =>
                      setRates(prev => [
                        ...prev,
                        {
                          occupancy_label: '1 Room - 2 Persons',
                          rooms: 1,
                          persons: 2,
                          rate_per_person: '',
                          basis_confirmed: false,
                          includes_tax: null,
                          season: 'standard',
                          valid_from: '',
                          valid_to: '',
                        },
                      ])
                    }
                    className="min-h-[40px] px-3 rounded-btn border border-line text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Rate Row</span>
                  </button>
                )}
              </div>

              {rates.length === 0 ? (
                <p className="text-sm text-text-2">No room rates added yet. Click &ldquo;Add Rate Row&rdquo; above.</p>
              ) : (
                <div className="space-y-4">
                  {rates.map((r, idx) => (
                    <div key={idx} className="p-4 rounded-card bg-surface border border-line-soft space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-semibold mb-1">Label</label>
                          <input
                            type="text"
                            disabled={isLockedLive}
                            value={r.occupancy_label}
                            onChange={e => {
                              const next = [...rates];
                              next[idx].occupancy_label = e.target.value;
                              setRates(next);
                            }}
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Persons / Room</label>
                          <input
                            type="number"
                            min={1}
                            max={8}
                            disabled={isLockedLive}
                            value={r.persons}
                            onChange={e => {
                              const next = [...rates];
                              next[idx].persons = Number(e.target.value) || 1;
                              setRates(next);
                            }}
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Rate / Person / Night (₹)</label>
                          <input
                            type="number"
                            min={1}
                            disabled={isLockedLive}
                            value={r.rate_per_person}
                            onChange={e => {
                              const next = [...rates];
                              next[idx].rate_per_person = e.target.value;
                              setRates(next);
                            }}
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Season</label>
                          <select
                            disabled={isLockedLive}
                            value={r.season}
                            onChange={e => {
                              const next = [...rates];
                              next[idx].season = e.target.value;
                              setRates(next);
                            }}
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          >
                            <option value="standard">Standard</option>
                            <option value="peak">Peak Season</option>
                            <option value="off">Off Season</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                        <div>
                          <label className="block text-xs font-semibold mb-1">Valid From</label>
                          <input
                            type="date"
                            disabled={isLockedLive}
                            value={r.valid_from}
                            onChange={e => {
                              const next = [...rates];
                              next[idx].valid_from = e.target.value;
                              setRates(next);
                            }}
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Valid To</label>
                          <input
                            type="date"
                            disabled={isLockedLive}
                            value={r.valid_to}
                            onChange={e => {
                              const next = [...rates];
                              next[idx].valid_to = e.target.value;
                              setRates(next);
                            }}
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">GST Included?</label>
                          <select
                            disabled={isLockedLive}
                            value={r.includes_tax === null ? 'unknown' : r.includes_tax ? 'yes' : 'no'}
                            onChange={e => {
                              const next = [...rates];
                              next[idx].includes_tax =
                                e.target.value === 'unknown' ? null : e.target.value === 'yes';
                              setRates(next);
                            }}
                            className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                          >
                            <option value="unknown">Not confirmed yet</option>
                            <option value="yes">Yes, GST included</option>
                            <option value="no">No, GST extra</option>
                          </select>
                        </div>
                      </div>

                      {!isLockedLive && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <label className="flex items-center gap-2 font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={r.basis_confirmed}
                              onChange={e => {
                                const next = [...rates];
                                next[idx].basis_confirmed = e.target.checked;
                                setRates(next);
                              }}
                              className="w-4 h-4 accent-accent"
                            />
                            <span>Confirm this rate is per person per night</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setRates(prev => prev.filter((_, i) => i !== idx))}
                            className="text-danger underline cursor-pointer"
                          >
                            Remove row
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {!isLockedLive && (
                <div className="flex flex-wrap justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSaveProperty(false)}
                    className="btn btn-secondary min-h-[44px] h-[44px] px-5 text-sm"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Draft</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep('photos')}
                    className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm"
                  >
                    Next: Photos →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: PHOTOS */}
          {activeStep === 'photos' && (
            <div className="rounded-card border border-line-soft bg-white p-6 space-y-5 shadow-xs">
              <div>
                <h2 className="text-xl font-bold text-text">Step 3: Property Photos (Up to 6 photos)</h2>
                <p className="text-xs text-text-2 mt-0.5">
                  At least 3 approved photos are recommended before going live. GPS location tags are automatically stripped.
                </p>
              </div>

              {!isLockedLive && (
                <div className="p-4 rounded-card bg-surface border border-line-soft flex flex-wrap items-center gap-3">
                  <select
                    aria-label="Photo category"
                    value={photoCat}
                    onChange={e => setPhotoCat(e.target.value)}
                    className="min-h-[44px] px-3 rounded-input border border-line text-sm bg-white"
                  >
                    <option value="room">Room</option>
                    <option value="exterior">Exterior</option>
                    <option value="view">Mountain View</option>
                    <option value="bathroom">Washroom</option>
                    <option value="common">Dining / Lounge</option>
                  </select>

                  <label className="btn btn-primary min-h-[44px] h-[44px] px-4 text-sm cursor-pointer">
                    <span>
                      {uploadingPhoto
                        ? 'Compressing & Uploading...'
                        : `Upload Photos (${activeHotel.images.length}/6)`}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/*"
                      disabled={uploadingPhoto || activeHotel.images.length >= 6}
                      onChange={handleUploadPhotos}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {photoFeedback && (
                <p className="text-xs font-semibold text-accent">{photoFeedback}</p>
              )}

              {activeHotel.images.length === 0 ? (
                <p className="text-sm text-text-2">No photos uploaded yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {activeHotel.images.map(img => (
                    <div key={img.id} className="p-2.5 rounded-card border border-line-soft space-y-2">
                      {img.signed_url ? (
                        <img
                          src={img.signed_url}
                          alt={img.caption || img.category}
                          className="w-full aspect-[4/3] object-cover rounded-input"
                        />
                      ) : (
                        <div className="w-full aspect-[4/3] bg-surface rounded-input flex items-center justify-center text-xs text-text-3">
                          Preview unavailable
                        </div>
                      )}
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold uppercase text-text-2">{img.category} · {img.status}</span>
                        {!isLockedLive && (
                          <button
                            type="button"
                            onClick={() => handleDeletePhoto(img.id)}
                            className="text-danger inline-flex items-center gap-1 font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActiveStep('contact')}
                  className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm"
                >
                  Next: Contact &amp; Docs →
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: CONTACT AND DOCUMENTS */}
          {activeStep === 'contact' && (
            <div className="rounded-card border border-line-soft bg-white p-6 space-y-5 shadow-xs">
              <div>
                <h2 className="text-xl font-bold text-text">
                  Step 4: Owner contact and documents (Private)
                </h2>
                <p className="text-xs text-text-2 mt-0.5">
                  Kept private with AadiYatra Operations for booking confirmations and verification.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Owner / Manager Name *</label>
                  <input
                    type="text"
                    disabled={isLockedLive}
                    value={ownerName}
                    onChange={e => setOwnerName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Primary Mobile *</label>
                  <input
                    type="tel"
                    disabled={isLockedLive}
                    value={ownerPhone}
                    onChange={e => setOwnerPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">WhatsApp Number</label>
                  <input
                    type="tel"
                    disabled={isLockedLive}
                    value={ownerWhatsapp}
                    onChange={e => setOwnerWhatsapp(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Booking Email</label>
                  <input
                    type="email"
                    disabled={isLockedLive}
                    value={ownerEmail}
                    onChange={e => setOwnerEmail(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Tourism Registration No.</label>
                  <input
                    type="text"
                    disabled={isLockedLive}
                    value={regNo}
                    onChange={e => setRegNo(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">GST Number (Optional)</label>
                  <input
                    type="text"
                    disabled={isLockedLive}
                    value={gstNo}
                    onChange={e => setGstNo(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-input border border-line text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Notes for AadiYatra Operations</label>
                <textarea
                  rows={2}
                  disabled={isLockedLive}
                  value={internalNote}
                  onChange={e => setInternalNote(e.target.value)}
                  className="w-full p-3 rounded-input border border-line text-sm"
                />
              </div>

              {!isLockedLive && (
                <div className="flex flex-wrap justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSaveProperty(false)}
                    className="btn btn-secondary min-h-[44px] h-[44px] px-5 text-sm"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Draft</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep('submit')}
                    className="btn btn-primary min-h-[44px] h-[44px] px-5 text-sm"
                  >
                    Next: Review &amp; Submit →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 5: SUBMIT & WHAT HAPPENS AFTER APPROVAL */}
          {activeStep === 'submit' && (
            <div className="rounded-card border border-line-soft bg-white p-6 space-y-6 shadow-xs">
              <div>
                <h2 className="text-xl font-bold text-text">Step 5: Checklist Summary &amp; Submit</h2>
                <p className="text-sm text-text-2 mt-1">
                  Current status: <strong>{statusLabel}</strong>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {[
                  { label: '1. Basic details filled', ok: step1Done, step: 'basic' as PartnerStep },
                  { label: '2. Private room rates added', ok: step2Done, step: 'rates' as PartnerStep },
                  { label: '3. At least 3 photos uploaded', ok: step3Done, step: 'photos' as PartnerStep },
                  { label: '4. Owner contact details saved', ok: step4Done, step: 'contact' as PartnerStep },
                ].map(chk => (
                  <div
                    key={chk.label}
                    className={`p-3.5 rounded-input border flex items-center justify-between gap-2 ${
                      chk.ok ? 'bg-accent-soft/60 border-accent/25 text-accent' : 'bg-surface border-line-soft text-text-2'
                    }`}
                  >
                    <span className="font-semibold">{chk.label}</span>
                    <button
                      type="button"
                      onClick={() => setActiveStep(chk.step)}
                      className="text-xs font-bold underline cursor-pointer"
                    >
                      {chk.ok ? 'Edit' : 'Complete'}
                    </button>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-card bg-surface border border-line-soft space-y-2 text-xs sm:text-sm text-text-2">
                <strong className="text-text block">What happens after approval?</strong>
                <p>1. Your property name and approved photos go Live inside matching AadiYatra tour packages.</p>
                <p>2. Travellers see combined cab + stay estimates computed securely on our server — never your confidential tariff.</p>
                <p>3. When a customer selects your property for a confirmed trip, our operations desk coordinates room confirmation directly with you.</p>
              </div>

              {!isLockedLive && (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => handleSaveProperty(false)}
                    className="btn btn-secondary min-h-[48px] px-6 text-sm"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveProperty(true)}
                    className="btn btn-primary min-h-[48px] px-6 text-sm"
                  >
                    <Send className="w-4 h-4" />
                    <span>Submit for AadiYatra Review</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      ) : null}
    </ConsoleShell>
  );
};

export default PartnerDashboardPage;
