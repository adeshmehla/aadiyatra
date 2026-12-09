/**
 * Comprehensive Packages Data & Pricing Engine
 * All pricing tables and figures below are SAMPLE DATA - replace with verified supplier rates before production.
 */

export type ComfortLevel = 'comfort' | 'premium' | 'luxury';
export type TripType = 'family' | 'couple' | 'group' | 'adventure' | 'pilgrimage';
export type PackageType = 'cab-stay' | 'cab-only';

export interface PriceTableEntry {
  comfort: number;  /* SAMPLE - replace with verified supplier rates */
  premium: number;  /* SAMPLE - replace with verified supplier rates */
  luxury: number;   /* SAMPLE - replace with verified supplier rates */
}

export interface ChildRule {
  freeUnderAge: number;
  childDiscountPercent: number; // e.g., 50% discount for children 0-11
  note: string;
}

export interface PackageItem {
  slug: string;
  name: string;
  duration: string;
  nights: number;
  days: number;
  durationCategory: '3-5' | '6-8' | '9-12';
  route: string;
  regions: ('himachal' | 'uttarakhand')[];
  destinations: string[]; // destination ids from destinations.ts
  pickups: string[];      // supported pickup city ids: 'delhi' | 'chandigarh' | 'haridwar' | 'other'
  tripTypes: TripType[];
  comfortLevels: ComfortLevel[];
  packageTypes: PackageType[];
  priceTable: Record<string, PriceTableEntry>; // Keyed by pickup id
  cabOnlyPriceTable: Record<string, number>;  // Per person for cab-only
  childRule: ChildRule;
  inclusions: string[];    // Top 3 inclusions displayed on card
  images: string[];        // Slot ids from images.ts (3-5 per package)
  seasonRules?: string[];  // Affected season rule ids
  badge?: string;          // Optional badge e.g. "Pilgrimage", "Flexible route"
}

export const PACKAGES: PackageItem[] = [
  // 1. Shimla-Manali 6N/7D
  {
    slug: 'shimla-manali',
    name: 'Shimla & Manali Mountain Panorama',
    duration: '6 nights / 7 days',
    nights: 6,
    days: 7,
    durationCategory: '6-8',
    route: 'Delhi/Chandigarh → Shimla → Kullu Valley → Manali → Solang Valley → Return',
    regions: ['himachal'],
    destinations: ['shimla', 'manali'],
    pickups: ['delhi', 'chandigarh', 'haridwar', 'other'],
    tripTypes: ['family', 'couple', 'group'],
    comfortLevels: ['comfort', 'premium', 'luxury'],
    packageTypes: ['cab-stay', 'cab-only'],
    badge: 'Flexible route',
    priceTable: {
      delhi: { comfort: 18500, premium: 23800, luxury: 32500 }, /* SAMPLE */
      chandigarh: { comfort: 16200, premium: 21500, luxury: 30200 }, /* SAMPLE */
      haridwar: { comfort: 19800, premium: 25100, luxury: 33800 }, /* SAMPLE */
      other: { comfort: 19000, premium: 24300, luxury: 33000 }, /* SAMPLE */
    },
    cabOnlyPriceTable: {
      delhi: 7800, chandigarh: 6400, haridwar: 8200, other: 8000, /* SAMPLE */
    },
    childRule: {
      freeUnderAge: 5,
      childDiscountPercent: 50,
      note: 'Kids below 5 complimentary; 5–11 years charged at 50% sharing room.',
    },
    inclusions: [
      'Dedicated private Sedan/SUV with hill chauffeur',
      'Comfort category hotel stay with daily Breakfast & Dinner',
      'All interstate road taxes, tolls, parking & 1 water bottle/pax/day',
    ],
    images: ['sm-1', 'sm-2', 'sm-3', 'sm-4'],
  },

  // 2. Manali-Kasol 5N/6D
  {
    slug: 'manali-kasol',
    name: 'Manali, Kasol & Parvati Valley',
    duration: '5 nights / 6 days',
    nights: 5,
    days: 6,
    durationCategory: '6-8',
    route: 'Delhi/Chandigarh → Kasol → Manikaran → Naggar → Old Manali → Return',
    regions: ['himachal'],
    destinations: ['manali', 'kasol'],
    pickups: ['delhi', 'chandigarh', 'haridwar', 'other'],
    tripTypes: ['couple', 'friends' as TripType, 'group', 'adventure'],
    comfortLevels: ['comfort', 'premium'],
    packageTypes: ['cab-stay', 'cab-only'],
    priceTable: {
      delhi: { comfort: 15200, premium: 19800, luxury: 27000 }, /* SAMPLE */
      chandigarh: { comfort: 13500, premium: 18100, luxury: 25300 }, /* SAMPLE */
      haridwar: { comfort: 16500, premium: 21100, luxury: 28300 }, /* SAMPLE */
      other: { comfort: 15800, premium: 20400, luxury: 27600 }, /* SAMPLE */
    },
    cabOnlyPriceTable: {
      delhi: 6900, chandigarh: 5700, haridwar: 7300, other: 7100, /* SAMPLE */
    },
    childRule: {
      freeUnderAge: 5,
      childDiscountPercent: 50,
      note: 'Children under 5 free without extra bed.',
    },
    inclusions: [
      'Riverside category stay in Kasol & Old Manali with Breakfast & Dinner',
      'Private cab for all transfers including Manikaran & Solang',
      'Sightseeing parking, tolls, state taxes & driver allowances included',
    ],
    images: ['mk-1', 'mk-2', 'mk-3', 'mk-4'],
  },

  // 3. Dharamshala-Bir-Khajjiar 6N/7D
  {
    slug: 'dharamshala-bir-khajjiar',
    name: 'Dharamshala, Bir Billing & Dalhousie',
    duration: '6 nights / 7 days',
    nights: 6,
    days: 7,
    durationCategory: '6-8',
    route: 'Delhi/Chandigarh → McLeod Ganj → Bir Landing → Dalhousie → Khajjiar → Return',
    regions: ['himachal'],
    destinations: ['dharamshala', 'bir-billing', 'khajjiar'],
    pickups: ['delhi', 'chandigarh', 'haridwar', 'other'],
    tripTypes: ['family', 'couple', 'adventure', 'group'],
    comfortLevels: ['comfort', 'premium', 'luxury'],
    packageTypes: ['cab-stay', 'cab-only'],
    badge: 'Flexible route',
    priceTable: {
      delhi: { comfort: 19500, premium: 25200, luxury: 34500 }, /* SAMPLE */
      chandigarh: { comfort: 17200, premium: 22900, luxury: 32200 }, /* SAMPLE */
      haridwar: { comfort: 20500, premium: 26200, luxury: 35500 }, /* SAMPLE */
      other: { comfort: 19900, premium: 25600, luxury: 34900 }, /* SAMPLE */
    },
    cabOnlyPriceTable: {
      delhi: 8200, chandigarh: 6800, haridwar: 8600, other: 8400, /* SAMPLE */
    },
    childRule: {
      freeUnderAge: 5,
      childDiscountPercent: 50,
      note: 'Children under 5 stay free; 50% discount for 5–11 years.',
    },
    inclusions: [
      'Panoramic Dhauladhar view rooms & pine valley stays',
      'Private dedicated cab from pick-up to drop-off',
      'Guided stops at Tibetan Monasteries and Khajjiar Meadow',
    ],
    images: ['dbk-1', 'dbk-2', 'dbk-3', 'dbk-4'],
  },

  // 4. Spiti Valley Expedition 8N/9D
  {
    slug: 'spiti-valley-expedition',
    name: 'Spiti Valley High-Altitude Expedition',
    duration: '8 nights / 9 days',
    nights: 8,
    days: 9,
    durationCategory: '9-12',
    route: 'Chandigarh → Narkanda → Sangla → Kalpa → Tabo → Kaza → Key → Chandratal → Manali',
    regions: ['himachal'],
    destinations: ['spiti', 'manali', 'shimla'],
    pickups: ['chandigarh', 'delhi', 'other'],
    tripTypes: ['adventure', 'group', 'couple'],
    comfortLevels: ['comfort', 'premium'],
    packageTypes: ['cab-stay', 'cab-only'],
    seasonRules: ['spiti'],
    priceTable: {
      chandigarh: { comfort: 26500, premium: 33500, luxury: 42000 }, /* SAMPLE */
      delhi: { comfort: 28900, premium: 35900, luxury: 44400 }, /* SAMPLE */
      haridwar: { comfort: 29500, premium: 36500, luxury: 45000 }, /* SAMPLE */
      other: { comfort: 28500, premium: 35500, luxury: 44000 }, /* SAMPLE */
    },
    cabOnlyPriceTable: {
      chandigarh: 12500, delhi: 14200, haridwar: 14800, other: 14000, /* SAMPLE */
    },
    childRule: {
      freeUnderAge: 7,
      childDiscountPercent: 40,
      note: 'High-altitude itinerary; recommended for children 7 years and older.',
    },
    inclusions: [
      'Sturdy high-ground-clearance SUV (Innova / 4x4) with veteran mountain driver',
      'Local homestays and heritage guesthouses with warm traditional meals',
      'All inner-line transit permits, fuel and high-altitude gear assistance',
    ],
    images: ['spiti-1', 'spiti-2', 'spiti-3', 'spiti-4'],
  },

  // 5. Haridwar-Rishikesh-Mussoorie 5N/6D
  {
    slug: 'haridwar-rishikesh-mussoorie',
    name: 'Haridwar, Rishikesh & Queen of Hills',
    duration: '5 nights / 6 days',
    nights: 5,
    days: 6,
    durationCategory: '6-8',
    route: 'Delhi/Haridwar → Har Ki Pauri → Tapovan Rishikesh → Mussoorie Mall Road → Return',
    regions: ['uttarakhand'],
    destinations: ['haridwar', 'rishikesh', 'mussoorie'],
    pickups: ['delhi', 'haridwar', 'chandigarh', 'other'],
    tripTypes: ['family', 'couple', 'pilgrimage', 'group'],
    comfortLevels: ['comfort', 'premium', 'luxury'],
    packageTypes: ['cab-stay', 'cab-only'],
    priceTable: {
      delhi: { comfort: 14800, premium: 19500, luxury: 28200 }, /* SAMPLE */
      haridwar: { comfort: 12400, premium: 17100, luxury: 25800 }, /* SAMPLE */
      chandigarh: { comfort: 15600, premium: 20300, luxury: 29000 }, /* SAMPLE */
      other: { comfort: 15000, premium: 19700, luxury: 28400 }, /* SAMPLE */
    },
    cabOnlyPriceTable: {
      delhi: 6200, haridwar: 4800, chandigarh: 6700, other: 6400, /* SAMPLE */
    },
    childRule: {
      freeUnderAge: 5,
      childDiscountPercent: 50,
      note: 'Kids below 5 stay free of charge.',
    },
    inclusions: [
      'Ganga riverside category stay & Mussoorie stay (Breakfast & Dinner)',
      'Private cab for all temple visits, parking & road taxes included',
      'Assistance for evening Ganga Aarti seating & 1 water bottle/pax/day',
    ],
    images: ['hrm-1', 'hrm-2', 'hrm-3', 'hrm-4'],
  },

  // 6. Kedarnath-Badrinath Do Dham 5N/6D
  {
    slug: 'kedarnath-badrinath-do-dham',
    name: 'Kedarnath & Badrinath Sacred Yatra',
    duration: '5 nights / 6 days',
    nights: 5,
    days: 6,
    durationCategory: '6-8',
    route: 'Haridwar → Guptkashi → Kedarnath Ji → Pipalkoti → Badrinath Ji → Haridwar',
    regions: ['uttarakhand'],
    destinations: ['kedarnath-badrinath', 'haridwar'],
    pickups: ['haridwar', 'delhi', 'chandigarh', 'other'],
    tripTypes: ['pilgrimage', 'family'],
    comfortLevels: ['comfort', 'premium'],
    packageTypes: ['cab-stay', 'cab-only'],
    badge: 'Pilgrimage',
    seasonRules: ['kedarnath-badrinath'],
    priceTable: {
      haridwar: { comfort: 17800, premium: 23400, luxury: 31000 }, /* SAMPLE */
      delhi: { comfort: 20900, premium: 26500, luxury: 34100 }, /* SAMPLE */
      chandigarh: { comfort: 21500, premium: 27100, luxury: 34700 }, /* SAMPLE */
      other: { comfort: 21000, premium: 26600, luxury: 34200 }, /* SAMPLE */
    },
    cabOnlyPriceTable: {
      haridwar: 7600, delhi: 9200, chandigarh: 9800, other: 9400, /* SAMPLE */
    },
    childRule: {
      freeUnderAge: 5,
      childDiscountPercent: 50,
      note: 'Children under 5 complimentary without separate seat/bed.',
    },
    inclusions: [
      'Clean pilgrimage category lodges with Breakfast & Dinner',
      'Experienced Garhwal mountain chauffeur & private cab',
      'Yatra registration assistance, tolls & parking charges included',
    ],
    images: ['kb-1', 'kb-2', 'kb-3', 'kb-4'],
  },

  // 7. Manali Only 3N/4D
  {
    slug: 'manali-short-break',
    name: 'Manali Long Weekend & Solang Valley',
    duration: '3 nights / 4 days',
    nights: 3,
    days: 4,
    durationCategory: '3-5',
    route: 'Delhi/Chandigarh → Mandi → Kullu → Old Manali → Solang Valley → Return',
    regions: ['himachal'],
    destinations: ['manali'],
    pickups: ['delhi', 'chandigarh', 'haridwar', 'other'],
    tripTypes: ['couple', 'friends' as TripType, 'adventure'],
    comfortLevels: ['comfort', 'premium', 'luxury'],
    packageTypes: ['cab-stay', 'cab-only'],
    priceTable: {
      delhi: { comfort: 11200, premium: 14800, luxury: 20500 }, /* SAMPLE */
      chandigarh: { comfort: 9800, premium: 13400, luxury: 19100 }, /* SAMPLE */
      haridwar: { comfort: 12100, premium: 15700, luxury: 21400 }, /* SAMPLE */
      other: { comfort: 11500, premium: 15100, luxury: 20800 }, /* SAMPLE */
    },
    cabOnlyPriceTable: {
      delhi: 5200, chandigarh: 4300, haridwar: 5600, other: 5400, /* SAMPLE */
    },
    childRule: {
      freeUnderAge: 5,
      childDiscountPercent: 50,
      note: 'Children under 5 free.',
    },
    inclusions: [
      'Clean valley-view hotel stay in Manali with Breakfast & Dinner',
      'Private dedicated cab for local sightseeing & Solang trip',
      'Tolls, location parking, state taxes & 24/7 mountain support',
    ],
    images: ['mo-1', 'mo-2', 'mo-3'],
  },

  // 8. Shimla Only 3N/4D
  {
    slug: 'shimla-short-break',
    name: 'Shimla Heritage & Kufri Woods',
    duration: '3 nights / 4 days',
    nights: 3,
    days: 4,
    durationCategory: '3-5',
    route: 'Delhi/Chandigarh → Timber Trail → Shimla Mall Road → Kufri Ridge → Return',
    regions: ['himachal'],
    destinations: ['shimla'],
    pickups: ['delhi', 'chandigarh', 'haridwar', 'other'],
    tripTypes: ['family', 'couple'],
    comfortLevels: ['comfort', 'premium', 'luxury'],
    packageTypes: ['cab-stay', 'cab-only'],
    priceTable: {
      delhi: { comfort: 10400, premium: 13900, luxury: 19200 }, /* SAMPLE */
      chandigarh: { comfort: 8800, premium: 12300, luxury: 17600 }, /* SAMPLE */
      haridwar: { comfort: 11200, premium: 14700, luxury: 20000 }, /* SAMPLE */
      other: { comfort: 10800, premium: 14300, luxury: 19600 }, /* SAMPLE */
    },
    cabOnlyPriceTable: {
      delhi: 4800, chandigarh: 3900, haridwar: 5200, other: 5000, /* SAMPLE */
    },
    childRule: {
      freeUnderAge: 5,
      childDiscountPercent: 50,
      note: 'Kids below 5 stay free.',
    },
    inclusions: [
      'Clean category hotel near Mall Road/Kufri with Breakfast & Dinner',
      'Private cab covering Jakhoo Temple, Ridge & Kufri',
      'All tolls, sightseeing parking & interstate clearances included',
    ],
    images: ['so-1', 'so-2', 'so-3'],
  },
];

/**
 * Calculates per-person starting rate and party estimated total
 */
export function calculatePackagePrice(
  pkg: PackageItem,
  options: {
    pickup?: string;
    comfort?: ComfortLevel;
    packageType?: PackageType;
    adults?: number;
    children?: number;
    rooms?: number;
  }
): {
  perPerson: number | null;
  partyTotal: number | null;
  isCustomQuote: boolean;
  notes: string;
} {
  const pickupKey = options.pickup && pkg.priceTable[options.pickup] ? options.pickup : 'delhi';
  const comfort = options.comfort || 'comfort';
  const isCabOnly = options.packageType === 'cab-only';

  let basePerPerson = 0;
  if (isCabOnly && pkg.cabOnlyPriceTable[pickupKey]) {
    basePerPerson = pkg.cabOnlyPriceTable[pickupKey];
  } else if (pkg.priceTable[pickupKey] && pkg.priceTable[pickupKey][comfort]) {
    basePerPerson = pkg.priceTable[pickupKey][comfort];
  } else {
    return { perPerson: null, partyTotal: null, isCustomQuote: true, notes: 'Quote on request' };
  }

  const adults = options.adults || 2;
  const children = options.children || 0;
  const rooms = options.rooms || Math.max(1, Math.ceil((adults + children * 0.5) / 2));

  // Compute party total
  // Base is calculated on 2 adults per room. If odd adults or extra rooms, minor room adjustment
  const adultTotal = adults * basePerPerson;
  const childRate = basePerPerson * (1 - pkg.childRule.childDiscountPercent / 100);
  const childTotal = children * childRate;

  // Extra room buffer if user explicitly requested more rooms than standard (1 per 2 pax)
  const standardRooms = Math.ceil(adults / 2);
  const extraRooms = Math.max(0, rooms - standardRooms);
  const roomSurcharge = extraRooms * (basePerPerson * 0.6); // 60% single supplement for extra room

  const partyTotal = Math.round(adultTotal + childTotal + roomSurcharge);

  return {
    perPerson: basePerPerson,
    partyTotal,
    isCustomQuote: false,
    notes: 'Based on 2 adults sharing a room',
  };
}
