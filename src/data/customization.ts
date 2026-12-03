/**
 * Customisation Options: Vehicles, Meal Plans, Add-ons and URL State Engine
 */

export interface VehicleOption {
  id: string;
  name: string;
  category: string;
  capacityText: string;
  luggageText: string;
  description: string;
  priceDiffTotal: number; // Flat difference for the vehicle across the whole trip
  image: string;
  slides: { src: string; modelLabel: string }[];
  isPopular?: boolean;
}

export const VEHICLE_OPTIONS: VehicleOption[] = [
  {
    id: 'sedan',
    name: 'Sedan (Dzire / Aura / Ciaz)',
    category: 'Sedan',
    capacityText: 'Up to 4 Passengers',
    luggageText: '2 Medium Bags (Boot space)',
    description: 'Fuel-efficient, comfortable for couples or small families with agile hill navigation.',
    priceDiffTotal: 0, // Baseline included in price
    image: '/images/suzukuDzire.jpg',
    slides: [
      { src: '/images/suzukuDzire.jpg', modelLabel: 'Maruti Dzire' },
      { src: '/images/HyundaiAURA_Colors.jpeg', modelLabel: 'Hyundai Aura' },
      { src: '/images/CiazSuzuki.jpeg', modelLabel: 'Suzuki Ciaz' },
    ],
  },
  {
    id: 'suv',
    name: 'Spacious MUV / SUV (Ertiga / Carens)',
    category: 'MUV / SUV',
    capacityText: 'Up to 6 Passengers',
    luggageText: '3 Bags + Roof Carrier',
    description: 'Extra legroom, elevated road clearance, and plenty of space for families with kids.',
    priceDiffTotal: 3800,
    image: '/images/SuzukiErtigadieselvariant.jpeg',
    slides: [
      { src: '/images/SuzukiErtigadieselvariant.jpeg', modelLabel: 'Maruti Ertiga MUV' },
    ],
    isPopular: true,
  },
  {
    id: 'premium-suv',
    name: 'Premium Hill SUV (Toyota Innova Crysta)',
    category: 'Premium SUV',
    capacityText: 'Up to 6 Passengers',
    luggageText: '4 Large Bags + Carrier',
    description: 'The undisputed gold standard of Himalayan mountain touring. Superior suspension, rear climate control, and captain recliner seats.',
    priceDiffTotal: 8400,
    image: '/images/innovanew.jpeg',
    slides: [
      { src: '/images/innovanew.jpeg', modelLabel: 'Toyota Innova' },
    ],
  },
  {
    id: 'tempo',
    name: 'Luxury Hill Cruiser (Tempo Traveller / Urbania)',
    category: 'Minibus / Tempo',
    capacityText: 'Up to 12 Passengers',
    luggageText: '10+ Bags Dedicated Space',
    description: 'Dedicated high-roof tempo traveller with pushback luxury seats, panoramic windows, and individual AC vents.',
    priceDiffTotal: 14500,
    image: '/images/ForceTempoTraveller.jpeg',
    slides: [
      { src: '/images/ForceTempoTraveller.jpeg', modelLabel: 'Force Tempo Traveller' },
      { src: '/images/UrbaniaTempoTraveller.jpeg', modelLabel: 'Force Urbania' },
    ],
  },
];

export interface MealPlanOption {
  id: 'room-only' | 'breakfast' | 'breakfast-dinner';
  name: string;
  badge: string;
  perPersonPerDayDiff: number;
  description: string;
}

export const MEAL_PLANS: MealPlanOption[] = [
  {
    id: 'room-only',
    name: 'Room Only (No Meals)',
    badge: 'Save ₹400 / day',
    perPersonPerDayDiff: -400,
    description: 'Total freedom to explore mountain cafes and local roadside dhabas for every meal.',
  },
  {
    id: 'breakfast',
    name: 'Daily Breakfast Included (CP)',
    badge: 'Included in Base',
    perPersonPerDayDiff: 0,
    description: 'Fresh, hot breakfast prepared daily at your hotel before heading out for sightseeing.',
  },
  {
    id: 'breakfast-dinner',
    name: 'Breakfast + Dinner Included (MAP)',
    badge: '+₹750 / day',
    perPersonPerDayDiff: 750,
    description: 'Hot breakfast plus full evening buffet or multi-course dinner waiting for you after a long day in the hills.',
  },
];

export interface AddonOption {
  id: string;
  name: string;
  tagline: string;
  pricePerPerson: number;
  priceFlat?: number;
  durationText: string;
  icon: string;
  applicablePackages?: string[];
}

export const AVAILABLE_ADDONS: AddonOption[] = [
  {
    id: 'extra-night',
    name: 'Add Extra 1 Night in Manali',
    tagline: 'Extend your holiday by 1 full day for relaxed cafe exploration & shopping without rushing.',
    pricePerPerson: 2200,
    durationText: '+1 Night / +1 Day',
    icon: '🌙',
  },
  {
    id: 'river-rafting',
    name: 'White Water Rafting (Beas River 7 km)',
    tagline: 'Grade II & III rapids with certified river guide, life jackets, and rescue kayaker.',
    pricePerPerson: 950,
    durationText: '1.5 Hours',
    icon: '🚣',
  },
  {
    id: 'paragliding-solang',
    name: 'Tandem Paragliding Flight in Solang',
    tagline: 'High-fly tandem glide with experienced pilot with bird-eye views of snow peaks and valley.',
    pricePerPerson: 2800,
    durationText: '15–20 Mins Flight',
    icon: '🪂',
  },
  {
    id: 'rohtang-pass-permit',
    name: 'Rohtang Pass Snow Zone Transit & Permit',
    tagline: 'Special NGT environmental pass and high-altitude cab permit to visit 13,058 ft Rohtang Pass.',
    priceFlat: 3500,
    pricePerPerson: 0,
    durationText: 'Full Day Excursion',
    icon: '🏔️',
  },
  {
    id: 'candlelight-dinner',
    name: 'Himalayan Candlelight Dinner Setup',
    tagline: 'Private romantic table setup with mountain view, floral arrangement, and chef special 4-course meal.',
    priceFlat: 2400,
    pricePerPerson: 0,
    durationText: 'Evening Special',
    icon: '🕯️',
  },
  {
    id: 'guided-heritage-walk',
    name: 'Old Shimla / Old Manali Guided Heritage Walk',
    tagline: '2-hour gentle walking tour led by local historian through hidden alleys, colonial villas, and folklore.',
    pricePerPerson: 600,
    durationText: '2 Hours',
    icon: '🧭',
  },
];

/**
 * State contract matching Section 2 of Prompt
 */
export interface PackageSelectionState {
  slug: string;
  search: {
    region: string;
    dest: string[];
    from: string;
    date: string;
    flex: boolean;
    adults: number;
    children: number;
    rooms: number;
    duration: string;
  };
  hotels: Record<string, { hotelId: string; roomId: string }>;
  sameComfortAcrossAll: boolean;
  comfortPreference: 'comfort' | 'premium' | 'luxury' | 'recommend';
  cab: { vehicleId: string };
  pickup: string;
  drop: string;
  meal: 'room-only' | 'breakfast' | 'breakfast-dinner';
  addons: string[];
  extraNights: number;
}
