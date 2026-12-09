/**
 * Canonical Hotel Readiness Rules & Plain-Language Admin Dictionary (Server)
 * - Configurable readiness groups: Required to go live, Required to show a price, Nice to have.
 * - Never exposes raw DB column names in admin/partner messages.
 */

export const REQUIRED_APPROVED_PHOTOS_COUNT = 3;

export const HOTEL_PLAIN_DICTIONARY = {
  hotelsPrivateTitle: 'Owner contact and documents (private)',
  ratesSectionTitle: 'Hotel rates (private, never shown to customers)',
  basisUnconfirmed: 'Not confirmed: is this rate per person per night?',
  taxUnknown: 'Not confirmed: does the rate include GST?',
  datesUnset: 'Rate dates not set, so the price may be outdated',
  pendingChangesTitle: 'Owner edits waiting for your approval',
  reviewChangesTitle: 'Review changes',
  starClaimNote: claim =>
    claim
      ? `Hotel says ${claim}. Not verified, so stars are hidden from customers.`
      : 'Not verified, so stars are hidden from customers.',
};

export const HOTEL_READINESS_GROUPS = {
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
      check: ({ images = [] }) =>
        images.filter(img => img.status === 'approved').length >= REQUIRED_APPROVED_PHOTOS_COUNT,
    },
  ],
  requiredToShowPrice: [
    {
      id: 'has_rates',
      label: 'At least one room rate is added',
      fieldId: 'hotel-section-rates',
      check: ({ rates = [] }) => Array.isArray(rates) && rates.length > 0,
    },
    {
      id: 'rate_basis_confirmed',
      label: HOTEL_PLAIN_DICTIONARY.basisUnconfirmed,
      fieldId: 'hotel-section-rates',
      check: ({ rates = [] }) =>
        Array.isArray(rates) &&
        rates.length > 0 &&
        rates.some(r => Boolean(r.basis_confirmed)),
    },
    {
      id: 'rate_dates_valid',
      label: HOTEL_PLAIN_DICTIONARY.datesUnset,
      fieldId: 'hotel-section-rates',
      check: ({ rates = [] }) =>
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
      label: HOTEL_PLAIN_DICTIONARY.taxUnknown,
      fieldId: 'hotel-section-rates',
      check: ({ rates = [] }) =>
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

export function evaluateHotelReadiness(hotel, { rates = [], privateDetails = null, images = [] } = {}) {
  const ctx = { hotel: hotel || {}, rates: rates || [], privateDetails, images: images || [] };

  const evalGroup = groupList =>
    groupList.map(rule => ({
      id: rule.id,
      label: rule.label,
      fieldId: rule.fieldId,
      met: Boolean(rule.check(ctx)),
    }));

  const requiredToGoLive = evalGroup(HOTEL_READINESS_GROUPS.requiredToGoLive);
  const requiredToShowPrice = evalGroup(HOTEL_READINESS_GROUPS.requiredToShowPrice);
  const niceToHave = evalGroup(HOTEL_READINESS_GROUPS.niceToHave);

  const missingGoLive = requiredToGoLive.filter(r => !r.met);
  const missingPrice = requiredToShowPrice.filter(r => !r.met);
  const missingNice = niceToHave.filter(r => !r.met);

  return {
    requiredToGoLive,
    requiredToShowPrice,
    niceToHave,
    canGoLive: missingGoLive.length === 0,
    canShowPrice: missingPrice.length === 0,
    isComplete: missingGoLive.length === 0 && missingPrice.length === 0 && missingNice.length === 0,
    totalMissingCount: missingGoLive.length + missingPrice.length + missingNice.length,
    missingGoLiveCount: missingGoLive.length,
    missingGoLiveLabels: missingGoLive.map(m => m.label),
  };
}
