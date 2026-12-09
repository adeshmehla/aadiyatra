/**
 * Phase C Admin Redesign Configuration & Plain-Language Dictionary (Client)
 * - Configurable readiness groups & scroll target field IDs.
 * - Status labels matching user specification across Hotels, Cabs, and Package Inquiries.
 */

export const REQUIRED_APPROVED_PHOTOS_COUNT = 3;

export const ADMIN_PLAIN_DICTIONARY = {
  hotelsPrivate: 'Owner contact and documents (private)',
  basisUnconfirmed: 'Not confirmed: is this rate per person per night?',
  taxUnknown: 'Not confirmed: does the rate include GST?',
  datesUnset: 'Rate dates not set, so the price may be outdated',
  pendingChanges: 'Owner edits waiting for your approval',
  reviewChanges: 'Review changes',
  supplierRates: 'Hotel rates (private, never shown to customers)',
  starClaimUnverified: (claim?: string | null) =>
    claim
      ? `Hotel says ${claim}. Not verified, so stars are hidden from customers.`
      : 'Hotel star claim is not verified, so stars are hidden from customers.',
};

export interface HotelStatusDisplay {
  label: 'Draft' | 'Waiting for review' | 'Needs changes' | 'Live' | 'Paused';
  badgeClass: string;
}

export const HOTEL_STATUS_DISPLAY: Record<string, HotelStatusDisplay> = {
  draft: { label: 'Draft', badgeClass: 'bg-surface text-text-2 border border-line-soft' },
  pending_review: {
    label: 'Waiting for review',
    badgeClass: 'bg-notice-bg text-[#5B4710] border border-notice-line',
  },
  rejected: {
    label: 'Needs changes',
    badgeClass: 'bg-notice-bg text-danger border border-danger/25',
  },
  approved: { label: 'Live', badgeClass: 'bg-accent-soft text-accent border border-accent/25' },
  suspended: { label: 'Paused', badgeClass: 'bg-surface text-text-3 border border-line' },
};

export interface ReadinessRule {
  id: string;
  label: string;
  fieldId: string;
  check: (ctx: { hotel: any; rates: any[]; privateDetails: any; images: any[] }) => boolean;
}

export const HOTEL_READINESS_GROUPS: {
  requiredToGoLive: ReadinessRule[];
  requiredToShowPrice: ReadinessRule[];
  niceToHave: ReadinessRule[];
} = {
  requiredToGoLive: [
    {
      id: 'name',
      label: 'Hotel name is entered',
      fieldId: 'hotel-field-name',
      check: ({ hotel }) => Boolean(String(hotel?.name || '').trim()),
    },
    {
      id: 'destination_area',
      label: 'Destination and area / locality are filled',
      fieldId: 'hotel-field-area',
      check: ({ hotel }) =>
        Boolean(String(hotel?.destination || '').trim()) &&
        Boolean(String(hotel?.area || '').trim()),
    },
    {
      id: 'location_note_or_address',
      label: 'Property address or distance note is filled',
      fieldId: 'hotel-field-location',
      check: ({ hotel }) =>
        Boolean(String(hotel?.address || '').trim()) ||
        Boolean(String(hotel?.location_note || '').trim()),
    },
    {
      id: 'meal_plan',
      label: 'Meal plan is selected',
      fieldId: 'hotel-field-meals',
      check: ({ hotel }) =>
        Boolean(String(hotel?.meal_plan_label || '').trim()) ||
        (Array.isArray(hotel?.meal_plans) && hotel.meal_plans.length > 0),
    },
    {
      id: 'approved_photos',
      label: `At least ${REQUIRED_APPROVED_PHOTOS_COUNT} approved photos`,
      fieldId: 'hotel-section-photos',
      check: ({ images }) =>
        (images || []).filter(img => img.status === 'approved').length >=
        REQUIRED_APPROVED_PHOTOS_COUNT,
    },
  ],
  requiredToShowPrice: [
    {
      id: 'has_rates',
      label: 'At least one room rate is added',
      fieldId: 'hotel-section-rates',
      check: ({ rates }) => Array.isArray(rates) && rates.length > 0,
    },
    {
      id: 'rate_basis_confirmed',
      label: ADMIN_PLAIN_DICTIONARY.basisUnconfirmed,
      fieldId: 'hotel-section-rates',
      check: ({ rates }) =>
        Array.isArray(rates) && rates.length > 0 && rates.some(r => Boolean(r.basis_confirmed)),
    },
    {
      id: 'rate_dates_valid',
      label: ADMIN_PLAIN_DICTIONARY.datesUnset,
      fieldId: 'hotel-section-rates',
      check: ({ rates }) =>
        Array.isArray(rates) &&
        rates.length > 0 &&
        rates.some(r => Boolean(r.valid_from) && Boolean(r.valid_to)),
    },
  ],
  niceToHave: [
    {
      id: 'amenities',
      label: 'Confirmed hotel facilities are ticked',
      fieldId: 'hotel-field-amenities',
      check: ({ hotel }) => Array.isArray(hotel?.amenities) && hotel.amenities.length > 0,
    },
    {
      id: 'gst_status',
      label: ADMIN_PLAIN_DICTIONARY.taxUnknown,
      fieldId: 'hotel-section-rates',
      check: ({ rates }) =>
        Array.isArray(rates) &&
        rates.length > 0 &&
        rates.every(r => r.includes_tax !== null && r.includes_tax !== undefined),
    },
    {
      id: 'guest_notes',
      label: 'Check-in / check-out times and honest guest notes added',
      fieldId: 'hotel-field-notes',
      check: ({ hotel }) => Array.isArray(hotel?.notes) && hotel.notes.length > 0,
    },
    {
      id: 'owner_contact',
      label: 'Owner phone, WhatsApp, or email saved',
      fieldId: 'hotel-section-contact',
      check: ({ privateDetails }) =>
        Boolean(
          privateDetails?.owner_phone ||
            privateDetails?.owner_whatsapp ||
            privateDetails?.owner_email
        ),
    },
    {
      id: 'registration_docs',
      label: 'Tourism registration or GST number recorded',
      fieldId: 'hotel-section-contact',
      check: ({ privateDetails }) =>
        Boolean(privateDetails?.registration_no || privateDetails?.gst_no),
    },
    {
      id: 'team_verified',
      label: 'Visited and verified in person by AadiYatra team',
      fieldId: 'hotel-section-verification',
      check: ({ hotel }) => Boolean(hotel?.verified_by_team),
    },
  ],
};

export interface EvaluatedReadiness {
  requiredToGoLive: Array<{ id: string; label: string; fieldId: string; met: boolean }>;
  requiredToShowPrice: Array<{ id: string; label: string; fieldId: string; met: boolean }>;
  niceToHave: Array<{ id: string; label: string; fieldId: string; met: boolean }>;
  canGoLive: boolean;
  canShowPrice: boolean;
  isComplete: boolean;
  liveCompletenessBadge: 'Complete' | 'Details missing';
}

export function evaluateClientHotelReadiness(
  hotel: any,
  rates: any[],
  privateDetails: any,
  images: any[]
): EvaluatedReadiness {
  const ctx = { hotel: hotel || {}, rates: rates || [], privateDetails, images: images || [] };
  const mapGroup = (rules: ReadinessRule[]) =>
    rules.map(rule => ({
      id: rule.id,
      label: rule.label,
      fieldId: rule.fieldId,
      met: Boolean(rule.check(ctx)),
    }));

  const requiredToGoLive = mapGroup(HOTEL_READINESS_GROUPS.requiredToGoLive);
  const requiredToShowPrice = mapGroup(HOTEL_READINESS_GROUPS.requiredToShowPrice);
  const niceToHave = mapGroup(HOTEL_READINESS_GROUPS.niceToHave);

  const canGoLive = requiredToGoLive.every(r => r.met);
  const canShowPrice = requiredToShowPrice.every(r => r.met);
  const isComplete = canGoLive && canShowPrice && niceToHave.every(r => r.met);

  return {
    requiredToGoLive,
    requiredToShowPrice,
    niceToHave,
    canGoLive,
    canShowPrice,
    isComplete,
    liveCompletenessBadge: isComplete ? 'Complete' : 'Details missing',
  };
}

export const CAB_BOARD_STAGES = [
  {
    id: 'new',
    label: 'New',
    description: 'Fresh cab requests needing initial check',
    matchBooking: (b: { status: string }) => b.status === 'Request Received',
  },
  {
    id: 'quoted',
    label: 'Quoted',
    description: 'Under verification / fare reviewed by ops',
    matchBooking: (b: { status: string }) => b.status === 'Under Verification',
  },
  {
    id: 'waiting',
    label: 'Waiting for customer',
    description: 'Revised fare sent, awaiting approval',
    matchBooking: (b: { status: string }) => b.status === 'Awaiting Customer Approval',
  },
  {
    id: 'confirmed',
    label: 'Confirmed',
    description: 'Confirmed bookings ready for driver dispatch',
    matchBooking: (b: { status: string }) => b.status === 'Confirmed',
  },
  {
    id: 'driver_assigned',
    label: 'Driver assigned',
    description: 'Driver and vehicle details shared',
    matchBooking: (b: { status: string }) => b.status === 'Driver Assigned',
  },
  {
    id: 'completed',
    label: 'Completed',
    description: 'Trips finished',
    matchBooking: (b: { status: string }) => b.status === 'Completed',
  },
  {
    id: 'cancelled',
    label: 'Cancelled',
    description: 'Cancelled or declined bookings',
    matchBooking: (b: { status: string }) =>
      b.status === 'Cancelled' || b.status === 'Rejected',
  },
] as const;

export type InquiryStatusValue = 'new' | 'contacted' | 'quoted' | 'booked' | 'lost';

export const INQUIRY_STATUS_OPTIONS: Array<{
  value: InquiryStatusValue;
  label: string;
  badgeClass: string;
}> = [
  { value: 'new', label: 'New', badgeClass: 'bg-notice-bg text-[#5B4710] border border-notice-line' },
  { value: 'contacted', label: 'Contacted', badgeClass: 'bg-surface text-text border border-line' },
  { value: 'quoted', label: 'Quoted', badgeClass: 'bg-accent-soft text-accent border border-accent/25' },
  { value: 'booked', label: 'Booked', badgeClass: 'bg-accent text-white border border-accent' },
  { value: 'lost', label: 'Lost', badgeClass: 'bg-surface text-text-3 border border-line-soft' },
];

export function formatWhatsAppUrl(rawPhone: string, prefillText: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  let normalized = digits;
  if (digits.length === 10) normalized = `91${digits}`;
  else if (digits.length === 11 && digits.startsWith('0')) normalized = `91${digits.slice(1)}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(prefillText)}`;
}
