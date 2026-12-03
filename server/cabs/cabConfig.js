/**
 * Server-Side Source of Truth for AadiYatra Private Outstation Cab Booking
 * - Calibrated against North India outstation benchmarks (MakeMyTrip, GozoCabs, Savaari):
 *   * One-way corridor fares factor empty hill return logistics + tolls + HP/UK green taxes + GST.
 *   * Round-trip fares enforce standard 250 km/day cumulative minimum billing cap (or actual route km if higher).
 *   * Transparent Extra-KM rate disclosed upfront after included KM allowance.
 * - Client-submitted fares are NEVER trusted by the backend.
 * - Pricing figures marked DEMO_RATE should be verified against supplier contracts before scaling.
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

/** @type {Array<{id: 'hatchback'|'sedan'|'suv'|'premium-suv'|'tempo', categoryName: string, exampleClassNote: string, passengerCapacity: number, luggageCapacity: string, acInfo: string, suitableFor: string, perKmSupplierRate: number, perKmMargin: number, extraKmRate: number, driverAllowancePerDay: number, baseTollAndStateTax: number, minChargeableKmPerDay: number, highAltitudeReady: boolean, image: string, slides: Array<{src: string, modelLabel: string}>}>} */
export const CAB_VEHICLES = [
  {
    id: 'hatchback',
    categoryName: 'Compact Hatchback',
    exampleClassNote: 'Swift / WagonR class (exact vehicle confirmed after allocation)',
    passengerCapacity: 4,
    luggageCapacity: '1–2 small trolley bags + backpacks',
    acInfo: 'Air-conditioned (switched off on steep hill climbs for engine safety)',
    suitableFor: 'Budget couples & solo travellers on smooth hill highways (up to 4 guests)',
    perKmSupplierRate: 8.5, // + ₹1.5 margin = ₹10/km rate
    perKmMargin: 1.5,
    extraKmRate: 10,
    driverAllowancePerDay: 350,
    baseTollAndStateTax: 900,
    minChargeableKmPerDay: 250,
    highAltitudeReady: false,
    image: '/images/SuzukiSwift.jpeg',
    slides: [
      { src: '/images/SuzukiSwift.jpeg', modelLabel: 'Maruti Swift' },
      { src: '/images/MarutiSuzukiWagonR.jpeg', modelLabel: 'Maruti WagonR' },
    ],
  },
  {
    id: 'sedan',
    categoryName: 'Private Sedan',
    exampleClassNote: 'Dzire / Aura / Ciaz class (exact vehicle confirmed after allocation)',
    passengerCapacity: 4,
    luggageCapacity: '2 medium trolley bags + 1 cabin bag',
    acInfo: 'Air-conditioned (switched off on steep hill ascents for engine safety)',
    suitableFor: 'Couples, solo travellers & small families (up to 4 guests)',
    perKmSupplierRate: 10, // + ₹2 margin = ₹12/km market rate
    perKmMargin: 2,
    extraKmRate: 12,
    driverAllowancePerDay: 400,
    baseTollAndStateTax: 950,
    minChargeableKmPerDay: 250,
    highAltitudeReady: false,
    image: '/images/suzukuDzire.jpg',
    slides: [
      { src: '/images/suzukuDzire.jpg', modelLabel: 'Maruti Dzire' },
      { src: '/images/HyundaiAURA_Colors.jpeg', modelLabel: 'Hyundai Aura' },
      { src: '/images/CiazSuzuki.jpeg', modelLabel: 'Suzuki Ciaz' },
    ],
  },
  {
    id: 'suv',
    categoryName: 'Private MUV / SUV',
    exampleClassNote: 'Ertiga / Carens MUV class (exact vehicle confirmed after allocation)',
    passengerCapacity: 6,
    luggageCapacity: '3–4 medium bags + roof carrier on request',
    acInfo: 'Dual-row AC with higher ground clearance for mountain curves',
    suitableFor: 'Families with children & groups of 4–6 travellers',
    perKmSupplierRate: 12.5, // + ₹2.5 margin = ₹15/km market rate
    perKmMargin: 2.5,
    extraKmRate: 15,
    driverAllowancePerDay: 450,
    baseTollAndStateTax: 1150,
    minChargeableKmPerDay: 250,
    highAltitudeReady: true,
    image: '/images/SuzukiErtigadieselvariant.jpeg',
    slides: [
      { src: '/images/SuzukiErtigadieselvariant.jpeg', modelLabel: 'Maruti Ertiga MUV' },
    ],
  },
  {
    id: 'premium-suv',
    categoryName: 'Private Premium SUV',
    exampleClassNote: 'Toyota Innova Crysta category (exact vehicle confirmed after allocation)',
    passengerCapacity: 6,
    luggageCapacity: '4–5 large suitcases + roof luggage carrier',
    acInfo: 'Rear-row climate vents, captain seats & heavy-duty hill suspension',
    suitableFor: 'Long Himalayan routes, elders & comfort-first families (up to 6 guests)',
    perKmSupplierRate: 16, // + ₹3 margin = ₹19/km market rate
    perKmMargin: 3,
    extraKmRate: 19,
    driverAllowancePerDay: 550,
    baseTollAndStateTax: 1350,
    minChargeableKmPerDay: 250,
    highAltitudeReady: true,
    image: '/images/innovanew.jpeg',
    slides: [
      { src: '/images/innovanew.jpeg', modelLabel: 'Toyota Innova' },
    ],
  },
  {
    id: 'tempo',
    categoryName: 'Private Tempo Traveller',
    exampleClassNote: 'Force Tempo / Urbania 12-Seater category (confirmed after allocation)',
    passengerCapacity: 12,
    luggageCapacity: '10+ large bags in dedicated rear compartment',
    acInfo: 'Individual passenger AC vents & pushback recliner seating',
    suitableFor: 'Large extended families & friend groups (7–12 travellers)',
    perKmSupplierRate: 23, // + ₹5 margin = ₹28/km market rate
    perKmMargin: 5,
    extraKmRate: 28,
    driverAllowancePerDay: 700,
    baseTollAndStateTax: 1950,
    minChargeableKmPerDay: 250,
    highAltitudeReady: true,
    image: '/images/ForceTempoTraveller.jpeg',
    slides: [
      { src: '/images/ForceTempoTraveller.jpeg', modelLabel: 'Force Tempo Traveller' },
      { src: '/images/UrbaniaTempoTraveller.jpeg', modelLabel: 'Force Urbania' },
    ],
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
  { id: 'spiti-valley', name: 'Spiti Valley', state: 'Himachal Pradesh', lat: 32.226, lng: 78.071, type: 'destination' },
  { id: 'rishikesh', name: 'Rishikesh', state: 'Uttarakhand', lat: 30.0869, lng: 78.2676, type: 'destination' },
  { id: 'mussoorie', name: 'Mussoorie', state: 'Uttarakhand', lat: 30.4598, lng: 78.0644, type: 'destination' },
  { id: 'kedarnath-badrinath', name: 'Kedarnath & Badrinath', state: 'Uttarakhand', lat: 30.7346, lng: 79.0669, type: 'destination' },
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
    id: 'chandigarh-dharamshala',
    from: 'Chandigarh',
    to: 'Dharamshala',
    oneWayDistanceKm: 245,
    estimatedDurationText: '5.5–6.5 hrs (via Anandpur Sahib–Una–Kangra)',
    defaultStops: ['Anandpur Sahib', 'Una', 'Kangra'],
    stateTaxMultiplier: 0.9,
    routeNote: 'Direct daytime drive with smooth Kangra valley approach.',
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
    id: 'chandigarh-kasol',
    from: 'Chandigarh',
    to: 'Kasol',
    oneWayDistanceKm: 255,
    estimatedDurationText: '6.5–7.5 hrs (via Kiratpur–Mandi–Bhuntar)',
    defaultStops: ['Bilaspur', 'Aut Tunnel', 'Bhuntar'],
    stateTaxMultiplier: 0.95,
    routeNote: 'Easy same-day Parvati Valley arrival from Chandigarh.',
  },
  {
    id: 'chandigarh-spiti',
    from: 'Chandigarh',
    to: 'Spiti Valley',
    oneWayDistanceKm: 425,
    estimatedDurationText: '14–16 hrs across 2 days recommended (via Shimla–Kinnaur–Kaza)',
    defaultStops: ['Shimla / Narkanda', 'Reckong Peo / Kalpa', 'Nako & Tabo'],
    stateTaxMultiplier: 1.45,
    requiresHighClearance: true,
    winterMonthsClosed: [11, 12, 1, 2, 3, 4],
    routeNote: 'High-altitude Himalayan passes. High-ground-clearance SUV/Innova/Tempo strongly recommended.',
  },
  {
    id: 'delhi-spiti',
    from: 'Delhi',
    to: 'Spiti Valley',
    oneWayDistanceKm: 675,
    estimatedDurationText: 'Multi-day transit via Shimla–Kinnaur–Tabo–Kaza',
    defaultStops: ['Shimla / Narkanda', 'Sangla / Kalpa', 'Tabo Monastery'],
    stateTaxMultiplier: 1.65,
    requiresHighClearance: true,
    winterMonthsClosed: [11, 12, 1, 2, 3, 4],
    routeNote: 'High-altitude expedition corridor. SUV or Premium SUV required for safe clearance.',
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
  {
    id: 'delhi-haridwar',
    from: 'Delhi',
    to: 'Haridwar',
    oneWayDistanceKm: 220,
    estimatedDurationText: '4.5–5.5 hrs (via Delhi–Meerut Expressway)',
    defaultStops: ['Khatauli', 'Roorkee'],
    stateTaxMultiplier: 0.8,
    routeNote: 'Direct expressway access to Har Ki Pauri ghats and hotels.',
  },
  {
    id: 'haridwar-rishikesh',
    from: 'Haridwar',
    to: 'Rishikesh',
    oneWayDistanceKm: 32,
    estimatedDurationText: '1–1.5 hrs (minimum 250 km/day commercial slab applies)',
    defaultStops: ['Nepali Farm', 'Tapovan'],
    stateTaxMultiplier: 0.55,
    routeNote: 'Short Ganga corridor transit billed under minimum outstation slab.',
  },
  {
    id: 'haridwar-kedarnath-badrinath',
    from: 'Haridwar',
    to: 'Kedarnath & Badrinath',
    oneWayDistanceKm: 235,
    estimatedDurationText: '7–9 hrs up to Sonprayag / Guptkashi trailhead',
    defaultStops: ['Devprayag', 'Rudraprayag', 'Guptkashi / Sonprayag'],
    stateTaxMultiplier: 1.35,
    requiresHighClearance: true,
    winterMonthsClosed: [11, 12, 1, 2, 3, 4],
    routeNote: 'Char Dham Yatra route. SUV/Premium SUV/Tempo recommended for steep Garhwal stretches.',
  },
];

export const CAB_INCLUDED_ITEMS = [
  'Dedicated private vehicle reserved exclusively for your group (no shared seats)',
  'Driver daily allowance (bhatta), food & overnight stay allowance',
  'All interstate road permits, hill state entry taxes & highway tolls',
  'GST (5%) and operational trip coordination support',
  'Fixed agreed route, pickup/drop buffer & pre-decided mid-way stops',
];

export const CAB_EXCLUDED_ITEMS = [
  'Extra distance beyond included KM limit (billed transparently per vehicle category)',
  'Unplanned sightseeing detours outside the confirmed route (approved upfront first)',
  'Restricted municipal / Mall Road private parking & special NGT permits (like Rohtang Pass)',
  'Personal meals, monument entry fees & trip extensions beyond original return date',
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
 * checks vehicle capacity, includes transparent KM slabs & extra-KM rates,
 * and computes supplier vs customer breakdown.
 */
export function calculateServerCabEstimate(input) {
  const minAdvanceHours = input.minAdvanceHours ?? DEFAULT_MIN_ADVANCE_HOURS;
  const pickup = (input.pickup || '').trim();
  const destination = (input.destination || '').trim();

  if (!pickup || !destination) {
    return { valid: false, error: 'Please select or enter both pickup location and destination.' };
  }

  if (pickup.toLowerCase() === destination.toLowerCase()) {
    return { valid: false, error: 'Pickup and destination cannot be the same city for an outstation journey.' };
  }

  const exclusionMsg = checkExcludedQuery(pickup) || checkExcludedQuery(destination);
  if (exclusionMsg) {
    return { valid: false, error: exclusionMsg };
  }

  if (!input.travelDate) {
    return { valid: false, error: 'Please select a travel date.' };
  }

  const now = new Date();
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
  const travelMonth = pickupDateObj.getMonth() + 1;

  // Custom unmapped corridor -> Operations quotes before confirmation instead of guessing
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
      kmPolicy: {
        includedKm: journeyType === 'round-trip' ? tripDays * vehicle.minChargeableKmPerDay : null,
        minKmPerDay: vehicle.minChargeableKmPerDay,
        extraKmRate: vehicle.extraKmRate,
        summary: `Extra KM beyond agreed route billed transparently at ₹${vehicle.extraKmRate}/km.`,
      },
      seasonalAdvisory: null,
      requiresHighClearance: false,
      pricing: null,
      internalCosting: null,
    };
  }

  // Winter / Seasonal Closure Advisory Check (e.g. Spiti, Kedarnath/Badrinath Nov-Apr)
  let seasonalAdvisory = null;
  if (Array.isArray(preset.winterMonthsClosed) && preset.winterMonthsClosed.includes(travelMonth)) {
    seasonalAdvisory = `High-altitude winter advisory: ${destination} roads/temples are typically snowbound between Nov and Apr. Operations verifies live BRO access before accepting payment.`;
  }

  // Market-calibrated KM & pricing calculation
  // One-way: actual point-to-point distance + 25 km pickup/drop buffer included; base tariff applies 1.15x hill-return adjustment (or min 250 km floor)
  // Round-trip: industry-standard cumulative cap of max(2 × highway km, 250 km × days)
  const includedKm =
    journeyType === 'one-way'
      ? Math.max(preset.oneWayDistanceKm + 25, vehicle.minChargeableKmPerDay)
      : Math.max(preset.oneWayDistanceKm * 2, vehicle.minChargeableKmPerDay * tripDays);

  const billableKm =
    journeyType === 'one-way'
      ? Math.max(Math.round(preset.oneWayDistanceKm * 1.15), vehicle.minChargeableKmPerDay)
      : includedKm;

  const supplierRouteBase = Math.round(billableKm * vehicle.perKmSupplierRate);
  const opsMarginBase = Math.round(billableKm * vehicle.perKmMargin);
  const driverAllowance = vehicle.driverAllowancePerDay * (journeyType === 'one-way' ? 1 : tripDays);
  const tollsAndStateTaxes = Math.round(
    vehicle.baseTollAndStateTax * preset.stateTaxMultiplier * (journeyType === 'one-way' ? 1 : 1.35)
  );
  const operationalCoordination = 350;

  const subtotalBeforeGst =
    supplierRouteBase + opsMarginBase + driverAllowance + tollsAndStateTaxes + operationalCoordination;
  const gstAmount = Math.round(subtotalBeforeGst * 0.05);
  const totalCustomerFare = Math.round((subtotalBeforeGst + gstAmount) / 50) * 50;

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
    seasonalAdvisory,
    requiresHighClearance: Boolean(preset.requiresHighClearance),
    kmPolicy: {
      includedKm,
      minKmPerDay: vehicle.minChargeableKmPerDay,
      extraKmRate: vehicle.extraKmRate,
      summary:
        journeyType === 'one-way'
          ? `Includes ${includedKm.toLocaleString('en-IN')} km (${preset.oneWayDistanceKm} km route + 25 km city pickup/drop buffer). Extra detours: ₹${vehicle.extraKmRate}/km.`
          : `Includes ${includedKm.toLocaleString('en-IN')} km (${tripDays} days × ${vehicle.minChargeableKmPerDay} km/day standard limit). Extra KM beyond limit: ₹${vehicle.extraKmRate}/km.`,
    },
    coordinates: pickupHub && destHub ? { pickup: pickupHub, destination: destHub } : null,
    pricing: {
      totalFare: totalCustomerFare,
      currency: 'INR',
      breakdown: [
        {
          label: `Private ${vehicle.categoryName} (${billableKm.toLocaleString('en-IN')} km tariff)`,
          amount: vehicleAndRouteCharge,
          included: true,
        },
        {
          label: `Driver allowance (${journeyType === 'one-way' ? 'transit' : `${tripDays} days`})`,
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
    internalCosting: {
      supplierCost: supplierRouteBase + driverAllowance + tollsAndStateTaxes,
      operationalCost: operationalCoordination,
      marginAmount: opsMarginBase,
    },
  };
}
