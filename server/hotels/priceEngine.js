/**
 * Server-Side Hotel Stay Pricing Engine
 * - Computes customer-facing hotel cost from private `hotel_rates` using the service role.
 * - Never exposes raw supplier `rate_per_person` or `hotel_rates` rows to the browser.
 * - Enforces strict input bounds, occupancy matching, and valid_from / valid_to window checks.
 */

export const HOTEL_MARKUP_RATE = 0.1; // 10% internal service margin applied server-side only

function isPositiveInt(val, max) {
  return typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= max;
}

function isNonNegativeInt(val, max) {
  return typeof val === 'number' && Number.isInteger(val) && val >= 0 && val <= max;
}

function isValidFutureOrTodayDate(dateStr, referenceTodayStr) {
  if (!dateStr) return true; // Optional when viewing flexible package estimates
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateStr) {
    return false;
  }
  return dateStr >= referenceTodayStr;
}

/**
 * Pure pricing calculator (used by `/api/hotel-price` and unit tests).
 *
 * @param {object} params
 * @param {object} params.hotel - Row from `public.hotels`
 * @param {Array<object>} params.rates - Rows from `public.hotel_rates` for this hotel
 * @param {object} params.input - `{ hotelSlug, nights, rooms, adults, children, mealPlan, checkInDate, season }`
 * @param {string} [params.todayDate] - YYYY-MM-DD override for deterministic testing
 */
export function computeServerHotelPrice({ hotel, rates, input, todayDate }) {
  const todayStr = todayDate || new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const hotelSlug = typeof input?.hotelSlug === 'string' ? input.hotelSlug.trim().toLowerCase() : '';
  const nights = Number(input?.nights);
  const rooms = Number(input?.rooms);
  const adults = Number(input?.adults);
  const children = input?.children === undefined || input?.children === null ? 0 : Number(input.children);
  const mealPlan = typeof input?.mealPlan === 'string' ? input.mealPlan.trim() : '';
  const checkInDate = input?.checkInDate ? String(input.checkInDate).trim() : '';
  const requestedSeason = typeof input?.season === 'string' && input.season.trim() ? input.season.trim() : 'standard';

  if (!hotelSlug || !/^[a-z0-9-]+$/.test(hotelSlug)) {
    return { valid: false, status: 400, error: 'Invalid hotel slug.' };
  }
  if (!isPositiveInt(nights, 30)) {
    return { valid: false, status: 400, error: 'Nights must be a whole number between 1 and 30.' };
  }
  if (!isPositiveInt(rooms, 20)) {
    return { valid: false, status: 400, error: 'Rooms must be a whole number between 1 and 20.' };
  }
  if (!isPositiveInt(adults, 60)) {
    return { valid: false, status: 400, error: 'Adults must be a whole number between 1 and 60.' };
  }
  if (!isNonNegativeInt(children, 40)) {
    return { valid: false, status: 400, error: 'Children must be a whole number between 0 and 40.' };
  }
  if (checkInDate && !isValidFutureOrTodayDate(checkInDate, todayStr)) {
    return { valid: false, status: 400, error: 'Check-in date must be a valid date today or in the future.' };
  }

  if (!hotel || hotel.status !== 'approved') {
    return { valid: false, status: 404, error: 'Approved hotel not found.' };
  }

  const allRates = Array.isArray(rates) ? rates : [];
  if (allRates.length === 0) {
    return {
      valid: true,
      status: 200,
      payload: {
        status: 'quote_on_request',
        reasonCode: 'RATES_MISSING',
        message: 'Quote on request — hotel has not published verified rates yet.',
        hotelSlug: hotel.slug,
        hotelName: hotel.name,
        customerStayPrice: null,
        currency: 'INR',
      },
    };
  }

  // Prefer matching season, falling back to 'standard'
  const seasonRates = allRates.filter(r => r.season === requestedSeason);
  const candidateRates = seasonRates.length > 0 ? seasonRates : allRates.filter(r => r.season === 'standard');
  const activePool = candidateRates.length > 0 ? candidateRates : allRates;

  // Date validity check if checkInDate was supplied and rates carry valid_from / valid_to
  if (checkInDate) {
    const validDatedRates = activePool.filter(r => {
      if (r.valid_from && checkInDate < r.valid_from) return false;
      if (r.valid_to && checkInDate > r.valid_to) return false;
      return true;
    });

    if (validDatedRates.length === 0) {
      return {
        valid: true,
        status: 200,
        payload: {
          status: 'quote_on_request',
          reasonCode: 'OUTSIDE_RATE_VALIDITY',
          message: 'Quote on request — selected travel dates fall outside the published hotel rate validity window.',
          hotelSlug: hotel.slug,
          hotelName: hotel.name,
          customerStayPrice: null,
          currency: 'INR',
        },
      };
    }
  }

  const totalGuests = adults + children;
  if (rooms > totalGuests) {
    return {
      valid: true,
      status: 200,
      payload: {
        status: 'needs_manual_quote',
        reasonCode: 'ROOMS_EXCEED_GUESTS',
        message: 'Needs manual quote — requested more rooms than total guests.',
        hotelSlug: hotel.slug,
        hotelName: hotel.name,
        customerStayPrice: null,
        currency: 'INR',
      },
    };
  }

  // Match occupancy per room cleanly (handles even split or +1 guest split across rooms)
  const basePerRoom = Math.floor(totalGuests / rooms);
  const remainder = totalGuests % rooms;
  const heavyRooms = remainder;
  const lightRooms = rooms - remainder;

  const findSingleRoomRate = personsCount =>
    activePool.find(r => Number(r.rooms) === 1 && Number(r.persons) === personsCount && (!checkInDate || ((!r.valid_from || checkInDate >= r.valid_from) && (!r.valid_to || checkInDate <= r.valid_to))));

  const lightRateRow = lightRooms > 0 ? findSingleRoomRate(basePerRoom) : null;
  const heavyRateRow = heavyRooms > 0 ? findSingleRoomRate(basePerRoom + 1) : null;

  if ((lightRooms > 0 && !lightRateRow) || (heavyRooms > 0 && !heavyRateRow)) {
    return {
      valid: true,
      status: 200,
      payload: {
        status: 'needs_manual_quote',
        reasonCode: 'UNSUPPORTED_OCCUPANCY',
        message: `Needs manual quote — occupancy of ${totalGuests} guest(s) across ${rooms} room(s) is not available in standard hotel slabs.`,
        hotelSlug: hotel.slug,
        hotelName: hotel.name,
        customerStayPrice: null,
        currency: 'INR',
      },
    };
  }

  // Meal plan compatibility note / check
  const hotelMeals = Array.isArray(hotel.meal_plans) ? hotel.meal_plans : [];
  if (
    mealPlan === 'breakfast_dinner' &&
    hotelMeals.includes('breakfast_or_dinner') &&
    !hotelMeals.includes('breakfast') &&
    !hotelMeals.includes('dinner')
  ) {
    return {
      valid: true,
      status: 200,
      payload: {
        status: 'needs_manual_quote',
        reasonCode: 'MEAL_PLAN_MISMATCH',
        message: 'Needs manual quote — hotel base rate includes either Breakfast or Dinner, not both.',
        hotelSlug: hotel.slug,
        hotelName: hotel.name,
        customerStayPrice: null,
        currency: 'INR',
      },
    };
  }

  // Compute server-only supplier cost + customer total (never return raw rate_per_person)
  const supplierNightlyCost =
    (lightRooms > 0 ? lightRooms * basePerRoom * Number(lightRateRow.rate_per_person) : 0) +
    (heavyRooms > 0 ? heavyRooms * (basePerRoom + 1) * Number(heavyRateRow.rate_per_person) : 0);

  const supplierTotalCost = Math.round(supplierNightlyCost * nights);
  if (supplierTotalCost <= 0) {
    return {
      valid: true,
      status: 200,
      payload: {
        status: 'quote_on_request',
        reasonCode: 'INVALID_COMPUTED_RATE',
        message: 'Quote on request — hotel tariff unavailable.',
        hotelSlug: hotel.slug,
        hotelName: hotel.name,
        customerStayPrice: null,
        currency: 'INR',
      },
    };
  }

  const customerStayPrice = Math.round((supplierTotalCost * (1 + HOTEL_MARKUP_RATE)) / 50) * 50;

  const usedRows = [lightRateRow, heavyRateRow].filter(Boolean);
  const basisConfirmed = usedRows.every(r => r.basis_confirmed === true);
  const includesTax = usedRows.every(r => r.includes_tax === true)
    ? true
    : usedRows.some(r => r.includes_tax === false)
    ? false
    : null;
  const validityDatesConfirmed = usedRows.every(r => Boolean(r.valid_from && r.valid_to));

  const priceNotes = [];
  if (!basisConfirmed) {
    priceNotes.push('Stay rate assumes per-person per-night basis (confirmation with hotel pending).');
  }
  if (includesTax === null) {
    priceNotes.push('GST tax inclusion not yet confirmed by the hotel.');
  } else if (includesTax === false) {
    priceNotes.push('Hotel taxes extra as applicable.');
  }
  if (!validityDatesConfirmed) {
    priceNotes.push('Seasonal validity dates are pending confirmation with the hotel.');
  }
  if (children > 0) {
    priceNotes.push('Child occupancy billed at room-sharing occupancy; confirm child/extra-bed terms before booking.');
  }

  return {
    valid: true,
    status: 200,
    payload: {
      status: 'priced',
      hotelSlug: hotel.slug,
      hotelName: hotel.name,
      destination: hotel.destination,
      nights,
      rooms,
      adults,
      children,
      customerStayPrice,
      currency: 'INR',
      basisConfirmed,
      includesTax,
      validityDatesConfirmed,
      priceNotes,
    },
    // Internal-only snapshot returned exclusively to server callers (stripped before browser response)
    _serverSnapshot: {
      supplierNightlyCost,
      supplierTotalCost,
      customerStayPrice,
      markupRate: HOTEL_MARKUP_RATE,
      basis: usedRows[0]?.basis || 'per_person_per_night',
      season: usedRows[0]?.season || 'standard',
      occupancySplit: [
        ...(lightRooms > 0 ? [`${lightRooms}x${basePerRoom}pax`] : []),
        ...(heavyRooms > 0 ? [`${heavyRooms}x${basePerRoom + 1}pax`] : []),
      ],
    },
  };
}
