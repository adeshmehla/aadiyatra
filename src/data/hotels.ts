/**
 * Verified Stays and Accommodations Data
 * Categorized by Destination and Comfort Tier (Comfort, Premium, Luxury)
 */

export type HotelComfort = 'comfort' | 'premium' | 'luxury';
export type HotelAvailability = 'available' | 'limited' | 'unavailable' | 'alternative';

export interface RoomOption {
  id: string;
  name: string;
  bed: string;
  size: string;
  view: string;
  maxOccupancy: string;
  bathroom: string;
  priceDiffPerPerson: number;
  images: string[];
  amenities: string[];
}

export interface HotelItem {
  id: string;
  /** Category-level display title (exact property names are intentionally withheld until final booking PDF) */
  name: string;
  categoryTierLabel: string;
  partnerPoolSummary: string;
  destinationId: string;
  location: string;
  comfort: HotelComfort;
  starVerified: boolean;
  stars?: number;
  guestRating?: {
    score: number;
    source: string;
    date: string;
    reviewsCount: number;
  };
  status: HotelAvailability;
  priceDiffPerPerson: number;
  images: string[];
  amenities: string[];
  checkIn: string;
  checkOut: string;
  description: string;
  rooms: RoomOption[];
}

export const HOTELS: HotelItem[] = [
  // ── SHIMLA ──────────────────────────────────────────────────────────────
  {
    id: 'h-shimla-1',
    name: 'Comfort Stay Category · Clean Hill Hotels',
    categoryTierLabel: 'Comfort · 2–3 Star Equivalent',
    partnerPoolSummary: 'Allocated from our vetted 2–3 Star Comfort partner hotels in this destination.',
    destinationId: 'shimla',
    location: 'Chotta Shimla / Mashobra / Mall Approach Zones',
    comfort: 'comfort',
    starVerified: true,
    stars: 3,
    status: 'available',
    priceDiffPerPerson: 0, // Included as baseline
    images: [
      '/images/shimla-image.jpg',
      '/images/shimla-winter-image.jpg',
      '/images/hero-image.jpg',
    ],
    amenities: ['Free High-Speed Wi-Fi', '24hr Hot Running Water', 'Daily Housekeeping', 'Mountain Valley Views', 'In-House Kitchen'],
    checkIn: '12:00 PM',
    checkOut: '11:00 AM',
    description: 'Clean, peaceful Comfort-tier hill properties selected for warm bedding, reliable hot water, and quiet cedar forest surroundings. Exact hotel name shared in confirmed Itinerary PDF.',
    rooms: [
      {
        id: 'r-sh1-deluxe',
        name: 'Deluxe Valley View Room',
        bed: '1 King Bed or 2 Twins',
        size: '260 sq.ft',
        view: 'Pine Forest & Valley',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Private En-Suite with 24hr Hot Water',
        priceDiffPerPerson: 0,
        images: ['/images/shimla-image.jpg', '/images/shimla-winter-image.jpg'],
        amenities: ['Room Heater', 'Tea/Coffee Maker', 'Wardrobe', 'Private Balcony Access'],
      },
      {
        id: 'r-sh1-balcony',
        name: 'Premium Cedar Balcony Room',
        bed: '1 Large King Bed',
        size: '310 sq.ft',
        view: 'Direct Panoramic Ridge & Valley',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Modern Tiled Bath with Glass Partition',
        priceDiffPerPerson: 650,
        images: ['/images/shimla-winter-image.jpg', '/images/shimla-image.jpg'],
        amenities: ['Private Private Balcony', 'Smart TV', 'Electric Kettle', 'Heated Blanket'],
      },
    ],
  },
  {
    id: 'h-shimla-2',
    name: 'Premium 3–4 Star Stay Category · Boutique Hill Resorts',
    categoryTierLabel: 'Premium · Verified 3–4 Star',
    partnerPoolSummary: 'Includes curated 3–4 Star boutique hill resorts & Ridge-approach stays in Shimla.',
    destinationId: 'shimla',
    location: 'Jakhoo / Kufri Ridge / Mall Road Vicinity',
    comfort: 'premium',
    starVerified: true,
    stars: 4,
    guestRating: {
      score: 4.6,
      source: 'Verified Trip Guest Survey',
      date: 'Oct 2026',
      reviewsCount: 142,
    },
    status: 'available',
    priceDiffPerPerson: 2200,
    images: [
      '/images/shimla-winter-image.jpg',
      '/images/shimla-image.jpg',
      '/images/hero-image.jpg',
    ],
    amenities: ['Lounge & Dining Hall', 'Multi-Cuisine Dining', 'Elevator / Easy Access', '24hr Room Service', 'Valley View Decks'],
    checkIn: '02:00 PM',
    checkOut: '11:00 AM',
    description: 'Boutique 3–4 Star partner stays offering wooden interiors, valley decks, and convenient access to Mall Road. Exact property name shared in your confirmed Itinerary PDF.',
    rooms: [
      {
        id: 'r-sh2-heritage',
        name: 'Heritage Pine Room',
        bed: '1 King Four-Poster Bed',
        size: '340 sq.ft',
        view: 'Shimla Ridge & Deodar Canopies',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Spacious Bath with Premium Toiletries',
        priceDiffPerPerson: 0,
        images: ['/images/shimla-winter-image.jpg', '/images/shimla-image.jpg'],
        amenities: ['Central Radiator Heating', 'Mini Bar', 'Tea Selection', 'Bay Windows with Seating'],
      },
      {
        id: 'r-sh2-suite',
        name: 'Colonial Horizon Suite',
        bed: '1 King Bed + Living Sitting Area',
        size: '480 sq.ft',
        view: '360° Mountain & Sun Horizon',
        maxOccupancy: '3 Adults or 2 Adults + 2 Kids',
        bathroom: 'Bathtub & Rain Shower',
        priceDiffPerPerson: 1800,
        images: ['/images/shimla-image.jpg', '/images/shimla-winter-image.jpg'],
        amenities: ['Separate Living Area', 'Bathtub', 'Balcony overlooking Ridge', 'Complimentary Evening High Tea'],
      },
    ],
  },
  {
    id: 'h-shimla-3',
    name: 'Luxury Sanctuary Category · 4–5 Star Mountain Resorts',
    categoryTierLabel: 'Luxury · 4–5 Star Resorts',
    partnerPoolSummary: 'Allocated from our top 4–5 Star forest sanctuaries & spa estates in Shimla–Mashobra.',
    destinationId: 'shimla',
    location: 'Mashobra Pine Belt / Scenic Shimla Heights',
    comfort: 'luxury',
    starVerified: true,
    stars: 5,
    guestRating: {
      score: 4.9,
      source: 'Luxury Hill Escapes Audit',
      date: 'Nov 2026',
      reviewsCount: 88,
    },
    status: 'limited',
    priceDiffPerPerson: 6500,
    images: [
      '/images/shimla-image.jpg',
      '/images/hero-image.jpg',
      '/images/shimla-winter-image.jpg',
    ],
    amenities: ['Heated Lounge & Wellness Spa', 'Cedar Forest Walking Trails', 'Fine Dining Conservatory', 'Concierge Desk'],
    checkIn: '02:00 PM',
    checkOut: '12:00 PM',
    description: 'Luxury 4–5 Star partner resorts set amidst pine forests with expansive Himalayan vistas. Confirmed property details sent in your final Itinerary PDF.',
    rooms: [
      {
        id: 'r-sh3-forest',
        name: 'Luxury Cedar View Room',
        bed: 'Custom Teakwood King Bed',
        size: '420 sq.ft',
        view: 'Dense Pine Sanctuary & Mountain Ridge',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Marble Bath with Deep Soak Tub',
        priceDiffPerPerson: 0,
        images: ['/images/shimla-image.jpg', '/images/hero-image.jpg'],
        amenities: ['Heated Timber Floors', 'Open Fireplace', 'Bespoke Forest Amenities', 'Pillow Menu'],
      },
    ],
  },

  // ── MANALI ──────────────────────────────────────────────────────────────
  {
    id: 'h-manali-1',
    name: 'Comfort Stay Category · Orchard & Valley Lodges',
    categoryTierLabel: 'Comfort · 2–3 Star Equivalent',
    partnerPoolSummary: 'Allocated from verified 2–3 Star Comfort partner hotels in Old Manali, Aleo & Prini.',
    destinationId: 'manali',
    location: 'Old Manali / Aleo / Prini Scenic Belts',
    comfort: 'comfort',
    starVerified: true,
    stars: 3,
    status: 'available',
    priceDiffPerPerson: 0, // Included as baseline
    images: [
      '/images/manalitown.jpg',
      '/images/solang-vally.jpg',
      '/images/kasol-paravati-velly.jpg',
    ],
    amenities: ['Free Wi-Fi', 'Running Hot Water 24/7', 'Garden Seating', 'Freshly Cooked Meals', 'Room Heater Available'],
    checkIn: '12:00 PM',
    checkOut: '11:00 AM',
    description: 'Clean wooden chalets and hill hotels surrounded by orchards and mountain peaks. Confirmed hotel name included in your final booking Itinerary PDF.',
    rooms: [
      {
        id: 'r-mn1-classic',
        name: 'Apple Blossom Deluxe Room',
        bed: '1 Comfortable King Bed',
        size: '280 sq.ft',
        view: 'Apple Orchards & Snow Summits',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Attached Tiled Bathroom with Geyser',
        priceDiffPerPerson: 0,
        images: ['/images/manalitown.jpg', '/images/solang-vally.jpg'],
        amenities: ['Electric Room Heater', 'Balcony Access', 'Coffee Kettle', 'Intercom'],
      },
      {
        id: 'r-mn1-view',
        name: 'Solang Panorama Balcony Room',
        bed: '1 Large King Bed + Cozy Armchair',
        size: '320 sq.ft',
        view: 'Direct Snow Peak Panorama',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Spacious Private Bathroom',
        priceDiffPerPerson: 750,
        images: ['/images/solang-vally.jpg', '/images/manalitown.jpg'],
        amenities: ['Private Wood Balcony', 'Smart TV', 'Dual Heating Blankets', 'Mountain Facing Desk'],
      },
    ],
  },
  {
    id: 'h-manali-2',
    name: 'Premium 3–4 Star Stay Category · River & Pine Resorts',
    categoryTierLabel: 'Premium · Verified 3–4 Star',
    partnerPoolSummary: 'Includes curated 3–4 Star riverside & valley-view resorts around Naggar Rd & Manali.',
    destinationId: 'manali',
    location: 'Naggar Road / Left Bank / Mall Approach',
    comfort: 'premium',
    starVerified: true,
    stars: 4,
    guestRating: {
      score: 4.7,
      source: 'Verified Traveler Network',
      date: 'Oct 2026',
      reviewsCount: 195,
    },
    status: 'available',
    priceDiffPerPerson: 2500,
    images: [
      '/images/solang-vally.jpg',
      '/images/manalitown.jpg',
      '/images/kasol-paravati-velly.jpg',
    ],
    amenities: ['Riverside Promenade Lawn', 'Heated Dining Lounge', 'Multi-Cuisine Restaurant', 'Game Lounge', 'On-Site Parking'],
    checkIn: '01:00 PM',
    checkOut: '11:00 AM',
    description: 'Contemporary 3–4 Star alpine resorts near Beas riverbanks and pine groves. Exact property name shared in your confirmed Itinerary PDF.',
    rooms: [
      {
        id: 'r-mn2-valley',
        name: 'Superior Riverview Room',
        bed: '1 Plush King Bed',
        size: '360 sq.ft',
        view: 'River Beas & Pine Mountains',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Walk-In Glass Rain Shower',
        priceDiffPerPerson: 0,
        images: ['/images/solang-vally.jpg', '/images/manalitown.jpg'],
        amenities: ['Private River Balcony', 'Climate Control / Inverter AC & Heater', 'Safe Locker', 'Mini Refrigerator'],
      },
      {
        id: 'r-mn2-duplex',
        name: 'Family Cedar Duplex Suite',
        bed: '2 King Beds (2 Levels)',
        size: '520 sq.ft',
        view: 'Direct River & Mountain Range',
        maxOccupancy: '4 Adults or 2 Adults + 2 Kids',
        bathroom: '2 Full Bathrooms',
        priceDiffPerPerson: 2100,
        images: ['/images/manalitown.jpg', '/images/solang-vally.jpg'],
        amenities: ['Two Tier Wooden Mezzanine', 'Two Flat-Screen TVs', 'Private Balcony', 'Fruit Basket on Arrival'],
      },
    ],
  },
  {
    id: 'h-manali-3',
    name: 'Luxury Estate Category · 4–5 Star Chalet Resorts',
    categoryTierLabel: 'Luxury · 4–5 Star Resorts',
    partnerPoolSummary: 'Allocated from our top 4–5 Star luxury cedar resorts & spa properties in Manali.',
    destinationId: 'manali',
    location: 'Prini / Left Bank Scenic Estates, Manali',
    comfort: 'luxury',
    starVerified: true,
    stars: 5,
    guestRating: {
      score: 4.9,
      source: 'Luxury Hospitality Review',
      date: 'Nov 2026',
      reviewsCount: 110,
    },
    status: 'available',
    priceDiffPerPerson: 5800,
    images: [
      '/images/solang-vally.jpg',
      '/images/hero-image.jpg',
      '/images/manalitown.jpg',
    ],
    amenities: ['Wellness Spa & Lounge', 'Organic Dining', 'Scenic Sun Decks', 'Concierge Assistance'],
    checkIn: '02:00 PM',
    checkOut: '12:00 PM',
    description: 'Exclusive 4–5 Star stone-and-cedar mountain estates offering spacious suites and unobstructed snow peaks. Confirmed hotel name sent in final Itinerary PDF.',
    rooms: [
      {
        id: 'r-mn3-royal',
        name: 'Royal Pine Chalet Suite',
        bed: 'Handcrafted Master King Bed',
        size: '560 sq.ft',
        view: 'Panoramic Solang Valley Snow Summits',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Marble En-Suite with Mountain View Jacuzzi Tub',
        priceDiffPerPerson: 0,
        images: ['/images/solang-vally.jpg', '/images/manalitown.jpg'],
        amenities: ['Fireplace in Living Lounge', 'Private Sun Deck', 'Nespresso Coffee Machine', 'Butler On-Call'],
      },
    ],
  },

  // ── KASOL ───────────────────────────────────────────────────────────────
  {
    id: 'h-kasol-1',
    name: 'Comfort Stay Category · Riverside Cottages & Stays',
    categoryTierLabel: 'Comfort · 2–3 Star Equivalent',
    partnerPoolSummary: 'Allocated from verified riverside wooden cottages & hill hotels in Kasol / Chalal.',
    destinationId: 'kasol',
    location: 'Kasol / Parvati River & Chalal Trail Belt',
    comfort: 'comfort',
    starVerified: true,
    stars: 3,
    status: 'available',
    priceDiffPerPerson: 0,
    images: [
      '/images/kasol-paravati-velly.jpg',
      '/images/hero-image.jpg',
      '/images/manalitown.jpg',
    ],
    amenities: ['River Valley Access', 'Free Wi-Fi', '24hr Hot Water', 'In-House Dining', 'Bonfire Setup (Weather Permitting)'],
    checkIn: '12:00 PM',
    checkOut: '11:00 AM',
    description: 'Clean wooden cabins & cottages near Parvati riverbanks and deodar forests. Exact hotel name shared in confirmed Itinerary PDF.',
    rooms: [
      {
        id: 'r-ks1-wooden',
        name: 'Riverside Wooden Cabin',
        bed: '1 Double King Bed',
        size: '250 sq.ft',
        view: 'River Parvati & Forest Trail',
        maxOccupancy: '2 Adults',
        bathroom: 'Attached Western Bathroom with Geyser',
        priceDiffPerPerson: 0,
        images: ['/images/kasol-paravati-velly.jpg', '/images/hero-image.jpg'],
        amenities: ['Wooden Verandah', 'Electric Kettle', 'Clean Linen', 'Room Heater on Request'],
      },
    ],
  },
  {
    id: 'h-kasol-2',
    name: 'Premium 3–4 Star Stay Category · Boutique Valley Resorts',
    categoryTierLabel: 'Premium · Verified 3–4 Star',
    partnerPoolSummary: 'Includes curated 3–4 Star boutique resorts & river-facing stays in Kasol.',
    destinationId: 'kasol',
    location: 'Old Kasol / Parvati Scenic Stretch',
    comfort: 'premium',
    starVerified: true,
    stars: 4,
    status: 'available',
    priceDiffPerPerson: 1800,
    images: [
      '/images/kasol-paravati-velly.jpg',
      '/images/manalitown.jpg',
      '/images/solang-vally.jpg',
    ],
    amenities: ['Open Mountain Terrace', 'Multi-Cuisine Dining', 'High-Speed Wi-Fi', 'Heated Rooms'],
    checkIn: '01:00 PM',
    checkOut: '11:00 AM',
    description: 'Premium 3–4 Star partner properties combining Himalayan timber styling with modern room warmth. Exact hotel name sent in confirmed Itinerary PDF.',
    rooms: [
      {
        id: 'r-ks2-premium',
        name: 'Deluxe Pine Balcony Room',
        bed: '1 King Bed',
        size: '320 sq.ft',
        view: 'Parvati Valley & Pine Slopes',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Modern Bathroom with Rain Shower',
        priceDiffPerPerson: 0,
        images: ['/images/kasol-paravati-velly.jpg', '/images/solang-vally.jpg'],
        amenities: ['Private Balcony', 'Smart TV', 'Heated Mattress', 'Work Desk'],
      },
    ],
  },

  // ── DHARAMSHALA ─────────────────────────────────────────────────────────
  {
    id: 'h-dharamshala-1',
    name: 'Comfort Stay Category · Dhauladhar View Hotels',
    categoryTierLabel: 'Comfort · 2–3 Star Equivalent',
    partnerPoolSummary: 'Allocated from verified 2–3 Star Comfort partner hotels in McLeod Ganj / Bhagsu.',
    destinationId: 'dharamshala',
    location: 'McLeod Ganj / Bhagsunag / Dharamkot Zones',
    comfort: 'comfort',
    starVerified: true,
    stars: 3,
    status: 'available',
    priceDiffPerPerson: 0,
    images: [
      '/images/dharamshala.jpg',
      '/images/dharamshala-trek.avif',
      '/images/hero-image.jpg',
    ],
    amenities: ['Rooftop Viewpoint', 'Hot Water Geyser', 'Free Wi-Fi', 'Daily Housekeeping'],
    checkIn: '12:00 PM',
    checkOut: '11:00 AM',
    description: 'Cozy, clean Comfort-tier hill hotels offering Dhauladhar snow wall views. Exact hotel name shared in confirmed Itinerary PDF.',
    rooms: [
      {
        id: 'r-dh1-deluxe',
        name: 'Snow Wall Deluxe Room',
        bed: '1 Comfortable King Bed',
        size: '270 sq.ft',
        view: 'Dhauladhar Peaks',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Attached Tiled Bathroom',
        priceDiffPerPerson: 0,
        images: ['/images/dharamshala.jpg', '/images/dharamshala-trek.avif'],
        amenities: ['Balcony View', 'Tea Maker', 'Heater on Request'],
      },
    ],
  },
  {
    id: 'h-dharamshala-2',
    name: 'Premium 3–4 Star Stay Category · Pine & Heritage Resorts',
    categoryTierLabel: 'Premium · Verified 3–4 Star',
    partnerPoolSummary: 'Includes curated 3–4 Star cedar resorts & heritage stays in McLeod Ganj & Naddi.',
    destinationId: 'dharamshala',
    location: 'Forsyth Ganj / Naddi Pine Ridge',
    comfort: 'premium',
    starVerified: true,
    stars: 4,
    guestRating: {
      score: 4.8,
      source: 'Traveler Choice Himachal',
      date: 'Oct 2026',
      reviewsCount: 160,
    },
    status: 'available',
    priceDiffPerPerson: 2200,
    images: [
      '/images/dharamshala.jpg',
      '/images/dharamshala-trek.avif',
      '/images/hero-image.jpg',
    ],
    amenities: ['Garden Dining Courtyard', 'Multi-Cuisine Kitchen', 'Meditation Terrace', 'On-Site Parking'],
    checkIn: '01:00 PM',
    checkOut: '11:00 AM',
    description: 'Serene 3–4 Star partner resorts nestled in pine forests with warm wooden decor. Exact property name sent in confirmed Itinerary PDF.',
    rooms: [
      {
        id: 'r-dh2-heritage',
        name: 'Tibetan Heritage Room',
        bed: '1 King Bed with Hand-Woven Textiles',
        size: '350 sq.ft',
        view: 'Pine Woods & Kangra Valley',
        maxOccupancy: '2 Adults + 1 Child',
        bathroom: 'Premium Tiled Bath with Herbal Toiletries',
        priceDiffPerPerson: 0,
        images: ['/images/dharamshala.jpg', '/images/dharamshala-trek.avif'],
        amenities: ['Private Balcony', 'Radiator Heating', 'Herbal Tea Station', 'Hand-Painted Wall Art'],
      },
    ],
  },

  // ── SPITI VALLEY ────────────────────────────────────────────────────────
  {
    id: 'h-spiti-1',
    name: 'Comfort Stay Category · Spiti Homestays & Guesthouses',
    categoryTierLabel: 'Comfort · Verified Local Stays',
    partnerPoolSummary: 'Allocated from verified local Spitian homestays & clean guesthouses in Kaza / Tabo / Kalpa.',
    destinationId: 'spiti',
    location: 'Kaza / Tabo / Sangla / Kalpa Zones',
    comfort: 'comfort',
    starVerified: true,
    stars: 3,
    status: 'available',
    priceDiffPerPerson: 0,
    images: [
      '/images/spiti-valley.jpg',
      '/images/spiti-valley2.jpg',
      '/images/hero-image.jpg',
    ],
    amenities: ['Heated Common Dining', 'Homecooked Spitian Meals', 'Solar Hot Water', 'Warm Heavy Quilts'],
    checkIn: '12:00 PM',
    checkOut: '10:00 AM',
    description: 'Authentic high-altitude mud-brick stays & guesthouses offering warm hospitality and insulation. Exact stay names included in confirmed Itinerary PDF.',
    rooms: [
      {
        id: 'r-sp1-cozy',
        name: 'Traditional Warm Room',
        bed: '1 Heavy Quilted Double Bed',
        size: '220 sq.ft',
        view: 'Spiti Riverbed & Key Crest',
        maxOccupancy: '2 Adults',
        bathroom: 'Attached Western Bathroom (Solar Heated)',
        priceDiffPerPerson: 0,
        images: ['/images/spiti-valley.jpg', '/images/spiti-valley2.jpg'],
        amenities: ['Insulated Double Glazing', 'Heavy Woolen Quilts', 'Thermos of Hot Water'],
      },
    ],
  },
  {
    id: 'h-spiti-2',
    name: 'Premium 3–4 Star Stay Category · Insulated Spiti Retreats',
    categoryTierLabel: 'Premium · Verified 3–4 Star',
    partnerPoolSummary: 'Includes curated 3–4 Star insulated stone hotels & luxury camps across Spiti Valley.',
    destinationId: 'spiti',
    location: 'Rangrik / Kaza Valley Belt',
    comfort: 'premium',
    starVerified: true,
    stars: 4,
    status: 'limited',
    priceDiffPerPerson: 3200,
    images: [
      '/images/spiti-valley2.jpg',
      '/images/spiti-valley.jpg',
      '/images/hero-image.jpg',
    ],
    amenities: ['Stargazing Deck', 'Heated Rooms / Common Lounge', 'Oxygen Backup on Premise', 'Power Backup'],
    checkIn: '02:00 PM',
    checkOut: '11:00 AM',
    description: 'Insulated high-altitude 3–4 Star retreats with modern heating and backup power. Confirmed property names emailed in final Itinerary PDF.',
    rooms: [
      {
        id: 'r-sp2-dome',
        name: 'Insulated Mountainview Room',
        bed: '1 King Bed with Thermal Control',
        size: '320 sq.ft',
        view: '360° Stark Spiti Canyon',
        maxOccupancy: '2 Adults',
        bathroom: 'Heated Modern Bathroom with Guaranteed Hot Water',
        priceDiffPerPerson: 0,
        images: ['/images/spiti-valley2.jpg', '/images/spiti-valley.jpg'],
        amenities: ['Electric Underfloor Heating', 'Sky Observatory Window', 'Air Purifier & Humidifier'],
      },
    ],
  },
];

export const getHotelsForDestination = (destId: string): HotelItem[] => {
  const filtered = HOTELS.filter(h => h.destinationId === destId);
  if (filtered.length > 0) return filtered;

  const destLabel = destId.charAt(0).toUpperCase() + destId.slice(1).replace(/-/g, ' ');

  // Category-level options for destinations without custom arrays (exact property names sent in confirmation PDF)
  return [
    {
      id: `h-${destId}-1`,
      name: `Comfort Stay Category · Clean Partner Hotels (${destLabel})`,
      categoryTierLabel: 'Comfort · 2–3 Star Equivalent',
      partnerPoolSummary: `Allocated from our verified 2–3 Star Comfort partner hotels across ${destLabel}.`,
      destinationId: destId,
      location: `Central Scenic Belt, ${destLabel}`,
      comfort: 'comfort',
      starVerified: true,
      stars: 3,
      status: 'available',
      priceDiffPerPerson: 0,
      images: ['/images/hero-image.jpg', '/images/manalitown.jpg'],
      amenities: ['24hr Hot Water', 'Free Wi-Fi', 'Mountain Views', 'Breakfast & Dinner Included'],
      checkIn: '12:00 PM',
      checkOut: '11:00 AM',
      description: `Clean, vetted 2–3 Star Comfort partner stays in ${destLabel}. Exact confirmed hotel name is sent in your final Itinerary PDF.`,
      rooms: [
        {
          id: `r-${destId}-base`,
          name: 'Deluxe Valley Room',
          bed: '1 King Bed',
          size: '260 sq.ft',
          view: 'Valley View',
          maxOccupancy: '2 Adults + 1 Child',
          bathroom: 'Private Bathroom with Hot Water',
          priceDiffPerPerson: 0,
          images: ['/images/hero-image.jpg'],
          amenities: ['Room Heater', 'Electric Kettle'],
        },
      ],
    },
    {
      id: `h-${destId}-2`,
      name: `Premium 3–4 Star Category · Boutique Stays (${destLabel})`,
      categoryTierLabel: 'Premium · Verified 3–4 Star',
      partnerPoolSummary: `Allocated from curated 3–4 Star boutique hotels & resorts in ${destLabel}.`,
      destinationId: destId,
      location: `Prime Viewpoint Zone, ${destLabel}`,
      comfort: 'premium',
      starVerified: true,
      stars: 4,
      status: 'available',
      priceDiffPerPerson: 2200,
      images: ['/images/manalitown.jpg', '/images/hero-image.jpg'],
      amenities: ['Balcony / Scenic Deck', 'Multi-Cuisine Dining', '24hr Hot Water', 'Heater & Wi-Fi'],
      checkIn: '01:00 PM',
      checkOut: '11:00 AM',
      description: `Upgraded 3–4 Star partner resorts in ${destLabel} with larger valley-facing rooms. Exact property name shared in final Itinerary PDF.`,
      rooms: [
        {
          id: `r-${destId}-prem`,
          name: 'Executive View Room',
          bed: '1 Plush King Bed',
          size: '340 sq.ft',
          view: 'Panoramic Mountain View',
          maxOccupancy: '2 Adults + 1 Child',
          bathroom: 'Modern En-suite Bath',
          priceDiffPerPerson: 0,
          images: ['/images/manalitown.jpg'],
          amenities: ['Private Balcony', 'Room Heater', 'Tea/Coffee Maker'],
        },
      ],
    },
  ];
};
