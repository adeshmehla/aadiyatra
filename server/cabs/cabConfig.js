/**
 * Server-Side Source of Truth for AadiYatra Private Outstation Cab Booking
 * - All fare math, distance tables, advance booking cutoffs, and exclusions live here.
 * - Client-submitted fares are NEVER trusted by the backend.
 * - Pricing figures marked DEMO_RATE should be replaced with live supplier contract tariffs.
 */

export const DEFAULT_MIN_ADVANCE_HOURS = 48;

export const EXCLUDED_KEYWORDS = [
  'shared',
  'share cab',
  'seat only',
  'per seat',
  'airport',
  'igi',
  't1',
  't2',
  't3',
  'railway',
  'train station',
  'new delhi station',
  'ndls',
  'hourly',
  'local rental',
  '8hr',
  '80km',
];

/** @type {Array<{id: 'sedan'|'suv'|'premium-suv'|'tempo', categoryName: string, exampleClassNote: string, passengerCapacity: number, luggageCapacity: string, acInfo: string, suitableFor: string, perKmSupplierRate: number, perKmMargin: number, driverAllowancePerDay: number, baseTollAndStateTax: number, minChargeableKmPerDay: number, image: string}>} */
export const CAB_VEHICLES = [
  {
    id: 'sedan',
    categoryName: 'Private Sedan',
    exampleClassNote: 'Dzire / Etios class (exact vehicle confirmed after allocation)',
    passengerCapacity: 4,
    luggageCapacity: '2 medium trolley bags + 1 cabin bag',
    acInfo: 'Air-conditioned (switched off on steep hill ascents for engine safety)',
    suitableFor: 'Couples, solo travellers & small families (up to 4 guests)',
    perKmSupplierRate: 12,
    perKmMargin: 3,
    driverAllowancePerDay: 400,
    baseTollAndStateTax: 950,
    minChargeableKmPerDay: 250,
    image: '/images/hero-image.jpg',
  },
  {
    id: 'suv',
    categoryName: 'Private SUV',
    exampleClassNote: 'Ertiga / Carens class (exact vehicle confirmed after allocation)',
    passengerCapacity: 6,
    luggageCapacity: '3–4 medium bags + roof carrier on request',
    acInfo: 'Dual-row AC with higher ground clearance for mountain curves',
    suitableFor: 'Families with children & groups of 4–6 travellers',
    perKmSupplierRate: 15,
    perKmMargin: 4,
    driverAllowancePerDay: 450,
    baseTollAndStateTax: 1150,
    minChargeableKmPerDay: 250,
    image: '/images/shimla-image.jpg',
  },
  {
    id: 'premium-suv',
    categoryName: 'Private Premium SUV',
    exampleClassNote: 'Innova Crysta category (exact vehicle confirmed after allocation)',
    passengerCapacity: 6,
    luggageCapacity: '4–5 large suitcases + roof luggage carrier',
    acInfo: 'Rear-row climate vents, captain seats & heavy-duty hill suspension',
    suitableFor: 'Long Himalayan routes, elders & comfort-first families (up to 6 guests)',
    perKmSupplierRate: 19,
    perKmMargin: 5,
    driverAllowancePerDay: 550,
    baseTollAndStateTax: 1350,
    minChargeableKmPerDay: 250,
    image: '/images/manalitown.jpg',
  },
  {
    id: 'tempo',
    categoryName: 'Private Tempo Traveller',
    exampleClassNote: '12-Seater High-Roof Hill Cruiser (confirmed after allocation)',
    passengerCapacity: 12,
    luggageCapacity: '10+ large bags in dedicated rear compartment',
    acInfo: 'Individual passenger AC vents & pushback recliner seating',
    suitableFor: 'Large extended families & friend groups (7–12 travellers)',
    perKmSupplierRate: 26,
    perKmMargin: 6,
    driverAllowancePerDay: 700,
    baseTollAndStateTax: 1950,
    minChargeableKmPerDay: 280,
    image: '/images/solang-vally.jpg',
  },
];

export const CAB_HUBS = [
  { id: 'delhi', name: 'Delhi', state: 'Delhi NCR', lat: 28.6139, lng: 77.209, type: 'pickup' },
  { id: 'chandigarh', name: 'Chandigarh', state: 'Chandigarh / Punjab', lat: 30.7333, lng: 76.7794, type: 'pickup' },
  { id: 'haridwar', name: 'Haridwar', state: 'Uttarakhand', lat: 29.9457, lng: 78.1642, type: 'both' },
  { id: 'shimla', name: 'Shimla', state: 'Himachal Pradesh', lat: 31.1048, lng: 77.1734, type: 'destination' },
  { id: 'manali', name: 'Manali', state: 'Himachal Pradesh', lat: 32.2432, lng: 77.1892, type: 'destination' },
  { id: 'dharamshala', name: 'Dharamshala', state: 'Himachal Pradesh', lat: 32.219, lng: 76.3234, type: 'destination' },
  { id: 'bir-billing', name: 'Bir Billing', state: 'Himachal Pradesh', lat: 32.0449, lng: 76.7235, type: 'destination' },
  { id: 'kasol', name: 'Kasol', state: 'Himachal Pradesh', lat: 32.01, lng: 77.315, type: 'destination' },
  { id: 'rishikesh', name: 'Rishikesh', state: 'Uttarakhand', lat: 30.0869, lng: 78.2676, type: 'destination' },
  { id: 'mussoorie', name: 'Mussoorie', state: 'Uttarakhand', lat: 30.4598, lng: 78.0644, type: 'destination' },
];

export const PRESET_ROUTES = [
  {
    id: 'delhi-manali',
    from: 'Delhi',
    to: 'Manali',
    oneWayDistanceKm: 530,
    estimatedDurationText: '11–13 hrs (mountain section via Kiratpur–Mandi–Kullu)',
    defaultStops: ['Murthal / Karnal (breakfast halt)', 'Bilaspur / Sundernagar', 'Kullu Valley'],
    stateTaxMultiplier: 1.25,
    routeNote: 'Includes Himachal Pradesh green tax & interstate commercial road permit.',
  },
  {
    id: 'delhi-shimla',
    from: 'Delhi',
    to: 'Shimla',
    oneWayDistanceKm: 345,
    estimatedDurationText: '7.5–9 hrs (via Ambala–Parwanoo–Solan)',
    defaultStops: ['Karnal / Ambala', 'Parwanoo (Himachal entry)', 'Solan'],
    stateTaxMultiplier: 1.0,
    routeNote: 'Drop up to closest permitted point near your hotel / Mall Road barrier.',
  },
  {
    id: 'chandigarh-manali',
    from: 'Chandigarh',
    to: 'Manali',
    oneWayDistanceKm: 280,
    estimatedDurationText: '7–8.5 hrs (new Kiratpur–Nerchowk four-lane corridor)',
    defaultStops: ['Kiratpur Sahib', 'Pandoh / Aut Tunnel', 'Kullu'],
    stateTaxMultiplier: 1.0,
    routeNote: 'Fastest mountain corridor into Kullu–Manali valley.',
  },
  {
    id: 'chandigarh-shimla',
    from: 'Chandigarh',
    to: 'Shimla',
    oneWayDistanceKm: 115,
    estimatedDurationText: '3.5–4 hrs (Himalayan Expressway via Kalka–Solan)',
    defaultStops: ['Parwanoo Timber Trail', 'Dharampur / Solan'],
    stateTaxMultiplier: 0.75,
    routeNote: 'Smooth hill drive ideal for short weekend family & couple breaks.',
  },
  {
    id: 'delhi-dharamshala',
    from: 'Delhi',
    to: 'Dharamshala',
    oneWayDistanceKm: 475,
    estimatedDurationText: '9.5–11 hrs (via Ambala–Una–Kangra)',
    defaultStops: ['Murthal', 'Anandpur Sahib / Una', 'Kangra Valley'],
    stateTaxMultiplier: 1.15,
    routeNote: 'Covers McLeod Ganj / Dharamkot approach road permits.',
  },
  {
    id: 'chandigarh-bir-billing',
    from: 'Chandigarh',
    to: 'Bir Billing',
    oneWayDistanceKm: 255,
    estimatedDurationText: '6.5–7.5 hrs (via Una / Mandi–Jogindernagar)',
    defaultStops: ['Kiratpur / Una', 'Mandi or Palampur'],
    stateTaxMultiplier: 0.95,
    routeNote: 'Drop at Bir Tibetan Colony / landing-site valley stays.',
  },
  {
    id: 'delhi-kasol',
    from: 'Delhi',
    to: 'Kasol',
    oneWayDistanceKm: 505,
    estimatedDurationText: '11–12.5 hrs (via Kiratpur–Bhuntar–Parvati Valley)',
    defaultStops: ['Murthal / Karnal', 'Mandi', 'Bhuntar (Parvati turn-off)'],
    stateTaxMultiplier: 1.2,
    routeNote: 'Private cab navigates up to Kasol / Manikaran valley road.',
  },
  {
    id: 'delhi-rishikesh',
    from: 'Delhi',
    to: 'Rishikesh',
    oneWayDistanceKm: 245,
    estimatedDurationText: '5.5–6.5 hrs (via Meerut–Muzaffarnagar–Haridwar)',
    defaultStops: ['Khatauli / Cheetal', 'Haridwar Bypass'],
    stateTaxMultiplier: 0.85,
    routeNote: 'Drop at Tapovan / Laxman Jhula / Shivpuri riverside properties.',
  },
  {
    id: 'delhi-mussoorie',
    from: 'Delhi',
    to: 'Mussoorie',
    oneWayDistanceKm: 290,
    estimatedDurationText: '6.5–8 hrs (via Delhi–Dehradun–Mussoorie)',
    defaultStops: ['Muzaffarnagar / Roorkee', 'Dehradun Foothills'],
    stateTaxMultiplier: 0.95,
    routeNote: 'Includes Uttarakhand green tax & Dehradun–Mussoorie climb.',
  },
  {
    id: 'haridwar-mussoorie',
    from: 'Haridwar',
    to: 'Mussoorie',
    oneWayDistanceKm: 88,
    estimatedDurationText: '3–3.5 hrs (via Dehradun Rajpur Road)',
    defaultStops: ['Dehradun'],
    stateTaxMultiplier: 0.65,
    routeNote: 'Short scenic Garhwal foothill climb.',
  },
];

export const CAB_INCLUDED_ITEMS = [
  'Dedicated private vehicle reserved exclusively for your group (no shared seats)',
  'Driver daily allowance, food & night stay allowance',
  'All interstate road permits, hill state entry taxes & highway tolls',
  'GST (5%) and operational trip coordination support',
  'Fixed agreed route and pre-decided mid-way stops',
];

export const CAB_EXCLUDED_ITEMS = [
  'Extra unplanned sightseeing detours outside the confirmed route (quoted upfront if added)',
  'Destination parking fees inside Mall Road / restricted private lots (unless added to confirmation)',
  'Personal meals, monument entry tickets & adventure permits (like Rohtang NGT pass)',
  'Waiting/extra-day extensions requested mid-trip beyond original return date',
];

export function checkExcludedQuery(text) {
  const lower = (text || '').toLowerCase();
  for (const kw of EXCLUDED_KEYWORDS) {
    if (lower.includes(kw)) {
      if (kw.includes('airport') || kw === 'igi' || kw === 't1' || kw === 't2' || kw === 't3') {
        return 'AadiYatra does not offer airport transfers. We exclusively handle pre-booked private outstation journeys.';
      }
      if (kw.includes('railway') || kw.includes('station') || kw === 'ndls') {
        return 'AadiYatra does not offer railway station transfers. Please enter your city/area for a full private outstation journey.';
      }
      if (kw.includes('shared') || kw.includes('share') || kw.includes('seat')) {
        return 'AadiYatra strictly provides 100% private vehicles reserved for your group — no shared cabs or per-seat bookings.';
      }
      if (kw.includes('hourly') || kw.includes('local') || kw.includes('8hr') || kw.includes('80km')) {
        return 'Local hourly taxi rentals are not supported. We operate multi-hour/multi-day private outstation trips.';
      }
    }
  }
  return null;
}

export function findPresetRoute(pickup, destination) {
  const p = pickup.trim().toLowerCase();
  const d = destination.trim().toLowerCase();
  return (
    PRESET_ROUTES.find(
      r =>
        (r.from.toLowerCase() === p && r.to.toLowerCase() === d) ||
        (r.from.toLowerCase() === d && r.to.toLowerCase() === p)
    ) || null
  );
}

export function findHubCoords(cityName) {
  const norm = cityName.trim().toLowerCase();
  return CAB_HUBS.find(h => h.name.toLowerCase() === norm || h.id === norm) || null;
}

/**
 * Server-side authoritative fare estimation engine.
 * Validates inputs, enforces minimum advance hours (default 48h),
 * checks vehicle capacity, and computes supplier vs customer transparent breakdown.
 */
export function calculateServerCabEstimate(input) {
  const minAdvanceHours = input.minAdvanceHours ?? DEFAULT_MIN_ADVANCE_HOURS;
  const pickup = (input.pickup || '').trim();
  const destination = (input.destination || '').trim();

  if (!pickup || !destination) {
    return { valid: false, error: 'Please enter both pickup location and destination.' };
  }

  if (pickup.toLowerCase() === destination.toLowerCase()) {
    return { valid: false, error: 'Pickup and destination cannot be the same city for an outstation journey.' };
  }

  const exclusionMsg = checkExcludedQuery(pickup) || checkExcludedQuery(destination);
  if (exclusionMsg) {
    return { valid: false, error: exclusionMsg };
  }

  // Validate travel date & minimum advance cutoff
  if (!input.travelDate) {
    return { valid: false, error: 'Please select a travel date.' };
  }

  const now = new Date();
  // Interpret travelDate at 08:00 AM local IST-friendly start of pickup day for comparison
  const pickupDateObj = new Date(`${input.travelDate}T08:00:00`);
  if (Number.isNaN(pickupDateObj.getTime())) {
    return { valid: false, error: 'Invalid travel date format.' };
  }

  const diffHours = (pickupDateObj.getTime() - now.getTime()) / (1000 * 60 * 60);
  if (diffHours < minAdvanceHours) {
    return {
      valid: false,
      code: 'TOO_CLOSE',
      error: 'Please book in advance so our team can arrange and verify your vehicle.',
      minAdvanceHours,
    };
  }

  const journeyType = input.journeyType === 'round-trip' ? 'round-trip' : 'one-way';
  let tripDays = 1;

  if (journeyType === 'round-trip') {
    if (!input.returnDate) {
      return { valid: false, error: 'Return date is required for round-trip journeys.' };
    }
    const returnDateObj = new Date(`${input.returnDate}T20:00:00`);
    if (Number.isNaN(returnDateObj.getTime()) || returnDateObj <= pickupDateObj) {
      return { valid: false, error: 'Return date must be on or after your travel date.' };
    }
    const msPerDay = 1000 * 60 * 60 * 24;
    tripDays = Math.max(2, Math.ceil((returnDateObj.getTime() - pickupDateObj.getTime()) / msPerDay));
  }

  const adults = Math.max(1, Number(input.adults) || 1);
  const children = Math.max(0, Number(input.children) || 0);
  const totalPassengers = adults + children;

  const vehicle = CAB_VEHICLES.find(v => v.id === input.vehicleId);
  if (!vehicle) {
    return { valid: false, error: 'Selected vehicle category is not supported.' };
  }

  if (totalPassengers > vehicle.passengerCapacity) {
    return {
      valid: false,
      error: `${vehicle.categoryName} supports up to ${vehicle.passengerCapacity} passengers. Please select a larger vehicle category for ${totalPassengers} travellers.`,
    };
  }

  const preset = findPresetRoute(pickup, destination);

  // If custom route outside standard highway table, DO NOT invent fake exact pricing!
  if (!preset) {
    return {
      valid: true,
      requiresOpsQuote: true,
      journeyType,
      pickup,
      destination,
      travelDate: input.travelDate,
      returnDate: journeyType === 'round-trip' ? input.returnDate : undefined,
      tripDays,
      adults,
      children,
      totalPassengers,
      vehicle,
      estimatedDistanceKm: null,
      estimatedDurationText: 'Operations team will calculate exact hill driving hours before confirming',
      defaultStops: [`${pickup} pickup`, `${destination} arrival (exact halts confirmed by coordinator)`],
      routeNote: 'Custom outstation corridor — our operations desk checks supplier rates and highway conditions before quoting.',
      pricing: null,
      internalCosting: null,
    };
  }

  // Authoritative pricing math for known corridor (DEMO_RATE tariff)
  const billableKm =
    journeyType === 'one-way'
      ? Math.max(preset.oneWayDistanceKm * 1.45, vehicle.minChargeableKmPerDay) // includes one-way hill return factor
      : Math.max(preset.oneWayDistanceKm * 2, vehicle.minChargeableKmPerDay * tripDays);

  const supplierRouteBase = Math.round(billableKm * vehicle.perKmSupplierRate);
  const opsMarginBase = Math.round(billableKm * vehicle.perKmMargin);
  const driverAllowance = vehicle.driverAllowancePerDay * (journeyType === 'one-way' ? 1 : tripDays);
  const tollsAndStateTaxes = Math.round(
    vehicle.baseTollAndStateTax * preset.stateTaxMultiplier * (journeyType === 'one-way' ? 1 : 1.35)
  );
  const operationalCoordination = 350;

  const subtotalBeforeGst = supplierRouteBase + opsMarginBase + driverAllowance + tollsAndStateTaxes + operationalCoordination;
  const gstAmount = Math.round(subtotalBeforeGst * 0.05);
  const totalCustomerFare = Math.round((subtotalBeforeGst + gstAmount) / 50) * 50;

  // Customer-facing transparent breakdown (NEVER reveals supplier cost or margin!)
  const vehicleAndRouteCharge = supplierRouteBase + opsMarginBase + operationalCoordination;

  const pickupHub = findHubCoords(pickup);
  const destHub = findHubCoords(destination);

  return {
    valid: true,
    requiresOpsQuote: false,
    isDemoTariff: true,
    journeyType,
    pickup,
    destination,
    travelDate: input.travelDate,
    returnDate: journeyType === 'round-trip' ? input.returnDate : undefined,
    tripDays,
    adults,
    children,
    totalPassengers,
    vehicle,
    estimatedDistanceKm: journeyType === 'one-way' ? preset.oneWayDistanceKm : preset.oneWayDistanceKm * 2,
    oneWayDistanceKm: preset.oneWayDistanceKm,
    estimatedDurationText: preset.estimatedDurationText,
    defaultStops: preset.defaultStops,
    routeNote: preset.routeNote,
    coordinates: pickupHub && destHub ? { pickup: pickupHub, destination: destHub } : null,
    pricing: {
      totalFare: totalCustomerFare,
      currency: 'INR',
      breakdown: [
        {
          label: `Private ${vehicle.categoryName} & route allocation`,
          amount: vehicleAndRouteCharge,
          included: true,
        },
        {
          label: 'Driver allowance & night charges',
          amount: driverAllowance,
          included: true,
        },
        {
          label: 'Highway tolls & hill state entry taxes',
          amount: tollsAndStateTaxes,
          included: true,
        },
        {
          label: 'Applicable GST (5%)',
          amount: gstAmount,
          included: true,
        },
      ],
      includedItems: CAB_INCLUDED_ITEMS,
      excludedItems: CAB_EXCLUDED_ITEMS,
    },
    // Private server-only costing (stripped before sending to customer endpoints)
    internalCosting: {
      supplierCost: supplierRouteBase + driverAllowance + tollsAndStateTaxes,
      operationalCost: operationalCoordination,
      marginAmount: opsMarginBase,
    },
  };
}
