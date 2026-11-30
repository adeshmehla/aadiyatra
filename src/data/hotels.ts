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
  name: string;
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
    name: 'Pine Ridge Hill Retreat',
    destinationId: 'shimla',
    location: 'Near Chotta Shimla, 12 min drive to Mall Road',
    comfort: 'comfort',
    starVerified: false,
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
    description: 'Clean, peaceful hill property away from noisy traffic with cedar forest views and attentive local staff.',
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
    name: 'The Heritage Woods Grand',
    destinationId: 'shimla',
    location: 'Jakhoo Hill Road, 5 min walk to Ridge Balustrade',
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
    amenities: ['Colonial Wooden Fireplace Lounge', 'Multi-Cuisine Dining', 'Elevator', '24hr Room Service', 'Valley View Decks'],
    checkIn: '02:00 PM',
    checkOut: '11:00 AM',
    description: 'Boutique colonial-style hotel featuring polished teakwood floors, quiet library lounge, and immediate proximity to Mall Road.',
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
    name: 'Wildflower Sanctuary & Spa',
    destinationId: 'shimla',
    location: 'Mashobra Ridge, 25 min scenic drive from Shimla',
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
    amenities: ['Indoor Heated Infinity Pool', 'Cedar Forest Walking Trails', 'Signature Ayurvedic Spa', 'Fine Dining Conservatory', 'Butler Service'],
    checkIn: '02:00 PM',
    checkOut: '12:00 PM',
    description: 'Premier 5-star mountain sanctuary set amidst 22 acres of virgin pine forest with unobstructed Greater Himalayan peak vistas.',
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
    name: 'Apple Orchard Mountain Villa',
    destinationId: 'manali',
    location: 'Log Huts Road, Old Manali',
    comfort: 'comfort',
    starVerified: false,
    status: 'available',
    priceDiffPerPerson: 0, // Included as baseline
    images: [
      '/images/manalitown.jpg',
      '/images/solang-vally.jpg',
      '/images/kasol-paravati-velly.jpg',
    ],
    amenities: ['Free Wi-Fi', 'Running Hot Water 24/7', 'Riverside Garden Lawn', 'Authentic Himachali Food on Order', 'Bonfire Pit'],
    checkIn: '12:00 PM',
    checkOut: '11:00 AM',
    description: 'Family-run wooden chalet surrounded by apple trees with quiet views of Rohtang peaks and bubbling Beas tributaries.',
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
    name: 'The River & Cedar Resort',
    destinationId: 'manali',
    location: 'Naggar Road, Aleo, 10 min from Mall Road',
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
    amenities: ['Riverside Promenade Lawn', 'Heated Indoor Lounge', 'Multi-Cuisine Glass Restaurant', 'Game Room & Billiards', 'Express Laundry'],
    checkIn: '01:00 PM',
    checkOut: '11:00 AM',
    description: 'Contemporary alpine resort directly overlooking the rushing Beas river and surrounded by mature pine groves.',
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
    name: 'Snow Valley Grand Estate & Spa',
    destinationId: 'manali',
    location: 'Prini, Left Bank Road, Manali',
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
    amenities: ['Temperature-Controlled Jacuzzi', 'Pine Scented Luxury Spa', 'Private Helipad Access', 'Curated Organic Dining', 'Private Chauffeur Lounge'],
    checkIn: '02:00 PM',
    checkOut: '12:00 PM',
    description: 'Exclusive 5-star mountain estate built from local river stone and seasoned cedar timber, offering ultimate privacy and luxury.',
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
    name: 'Parvati Riverside Pine Cottages',
    destinationId: 'kasol',
    location: 'Chalal Trail, 5 min walk from Kasol bridge',
    comfort: 'comfort',
    starVerified: false,
    status: 'available',
    priceDiffPerPerson: 0,
    images: [
      '/images/kasol-paravati-velly.jpg',
      '/images/hero-image.jpg',
      '/images/manalitown.jpg',
    ],
    amenities: ['Direct Parvati River Access', 'Riverside Cafe', 'Free Wi-Fi', '24hr Hot Water', 'Evening Music & Bonfire'],
    checkIn: '12:00 PM',
    checkOut: '11:00 AM',
    description: 'Charming wooden cabins right along the turquoise waters of Parvati river under towering deodar canopies.',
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
    name: 'The Parvati Heights Boutique Resort',
    destinationId: 'kasol',
    location: 'Old Kasol Road',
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
    amenities: ['Riverfacing Open Terrace', 'Multi-Cuisine Cafe & Bakery', 'High-Speed Starlink Wi-Fi', 'Heated Rooms', 'Travel Desk'],
    checkIn: '01:00 PM',
    checkOut: '11:00 AM',
    description: 'Premium boutique stay combining rustic Himalayan architecture with modern amenities, great espresso, and river vistas.',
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
    name: 'Dhauladhar Valley View Lodge',
    destinationId: 'dharamshala',
    location: 'Bhagsunag Road, McLeod Ganj',
    comfort: 'comfort',
    starVerified: false,
    status: 'available',
    priceDiffPerPerson: 0,
    images: [
      '/images/dharamshala.jpg',
      '/images/dharamshala-trek.avif',
      '/images/hero-image.jpg',
    ],
    amenities: ['Tibetan Rooftop Cafe', 'Hot Water Geyser', 'Free Wi-Fi', 'Mountain Sunrise Viewpoint', 'Filtered Drinking Water'],
    checkIn: '12:00 PM',
    checkOut: '11:00 AM',
    description: 'Cozy, clean hill lodge positioned to offer direct morning views of the sharp Dhauladhar snow wall.',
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
    name: 'The Norbulingka Cedar Retreat',
    destinationId: 'dharamshala',
    location: 'Forsyth Ganj, McLeod Ganj Pine Belt',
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
    amenities: ['Traditional Tibetan Wood Craft Decor', 'Organic Garden Dining', 'Meditation Pavilion', 'Library', 'Electric Car Charging'],
    checkIn: '01:00 PM',
    checkOut: '11:00 AM',
    description: 'Serene heritage resort showcasing Tibetan woodwork and peaceful Japanese-style gardens amidst towering deodar pines.',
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
    name: 'Kaza Monastery View Homestay',
    destinationId: 'spiti',
    location: 'New Kaza, Spiti Valley',
    comfort: 'comfort',
    starVerified: false,
    status: 'available',
    priceDiffPerPerson: 0,
    images: [
      '/images/spiti-valley.jpg',
      '/images/spiti-valley2.jpg',
      '/images/hero-image.jpg',
    ],
    amenities: ['Heated Bukhari Stove', 'Warm Homecooked Spitian Meals', 'Oxygen Cylinder on Premise', 'Solar Hot Water', 'Warm Yak Blankets'],
    checkIn: '12:00 PM',
    checkOut: '10:00 AM',
    description: 'Authentic high-altitude mud-brick homestay run by a welcoming Spitian family with exceptional warmth and fresh barley bread.',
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
    name: 'The Grand Spiti Retreat & Stargazer Dome',
    destinationId: 'spiti',
    location: 'Rangrik / Kaza Edge',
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
    amenities: ['Telescope Stargazing Deck', 'Centralized Floor Heating', 'Oxygen-Concentrated Common Lounge', 'In-House Cafe', 'Satellite Internet'],
    checkIn: '02:00 PM',
    checkOut: '11:00 AM',
    description: 'The highest standard of comfort in the cold desert with insulated stone construction, modern power backup, and telescope stargazing.',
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

  // Fallback generic comfort/premium hotels if destination has no specific entry
  return [
    {
      id: `h-${destId}-1`,
      name: `Hillview Verified Stay (${destId.charAt(0).toUpperCase() + destId.slice(1)})`,
      destinationId: destId,
      location: 'Central Scenic Location',
      comfort: 'comfort',
      starVerified: false,
      status: 'available',
      priceDiffPerPerson: 0,
      images: ['/images/hero-image.jpg', '/images/manalitown.jpg'],
      amenities: ['24hr Hot Water', 'Free Wi-Fi', 'Mountain Views', 'Breakfast Included'],
      checkIn: '12:00 PM',
      checkOut: '11:00 AM',
      description: 'Clean, verified partner hotel with mountain views and courteous staff.',
      rooms: [
        {
          id: `r-${destId}-base`,
          name: 'Deluxe Room',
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
  ];
};
