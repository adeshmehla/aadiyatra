/**
 * Destinations, Regions, Hubs and Data-driven Seasonal Advisory Rules
 * Operations team can easily adjust active months or closure notices here.
 */

export type RegionId = 'himachal' | 'uttarakhand';

export interface Destination {
  id: string;
  name: string;
  region: RegionId;
  tagline?: string;
  tag?: string;
  imageSlot?: string;
  defaultDeparture?: string;
  seasonalAdvisory?: {
    // Months where travel access is restricted or weather-sensitive (1 = Jan, 12 = Dec)
    affectedMonths: number[];
    notice: string;
  };
}

export interface Region {
  id: RegionId;
  name: string;
  destinations: Destination[];
}

export const REGIONS: Region[] = [
  {
    id: 'himachal',
    name: 'Himachal Pradesh',
    destinations: [
      {
        id: 'shimla',
        name: 'Shimla',
        region: 'himachal',
        tagline: 'Colonial ridge, Mall Road & pine forests',
        tag: 'Popular',
        imageSlot: 'sm-1',
      },
      {
        id: 'manali',
        name: 'Manali',
        region: 'himachal',
        tagline: 'Snow peaks, Solang Valley & apple orchards',
        tag: 'Top Choice',
        imageSlot: 'mo-1',
      },
      {
        id: 'kasol',
        name: 'Kasol',
        region: 'himachal',
        tagline: 'Parvati river cafes, pine trails & serenity',
        tag: 'Scenic',
        imageSlot: 'mk-1',
      },
      {
        id: 'spiti',
        name: 'Spiti Valley',
        region: 'himachal',
        tagline: 'High-altitude desert, monasteries & rugged passes',
        tag: 'Adventure',
        imageSlot: 'spiti-1',
        seasonalAdvisory: {
          affectedMonths: [11, 12, 1, 2, 3, 4], // Nov through Apr (Winter snowbound)
          notice: 'Roads from Manali to Spiti are usually closed in winter because of heavy snow. Road and temple access depends on weather. We confirm the latest status before you pay.',
        },
      },
      {
        id: 'dharamshala',
        name: 'Dharamshala',
        region: 'himachal',
        tagline: 'Tibetan monasteries, McLeod Ganj & Kangra tea',
        tag: 'Culture',
        imageSlot: 'dbk-1',
      },
      {
        id: 'bir-billing',
        name: 'Bir-Billing',
        region: 'himachal',
        tagline: 'World-class paragliding & peaceful monasteries',
        tag: 'Thrill',
        imageSlot: 'dbk-2',
      },
      {
        id: 'khajjiar',
        name: 'Khajjiar',
        region: 'himachal',
        tagline: 'Mini Switzerland, pine meadows & lake views',
        tag: 'Romantic',
        imageSlot: 'dbk-4',
      },
    ],
  },
  {
    id: 'uttarakhand',
    name: 'Uttarakhand',
    destinations: [
      {
        id: 'haridwar',
        name: 'Haridwar',
        region: 'uttarakhand',
        tagline: 'Evening Ganga Aarti at Har Ki Pauri & sacred ghats',
        tag: 'Spiritual',
        imageSlot: 'hrm-1',
      },
      {
        id: 'rishikesh',
        name: 'Rishikesh',
        region: 'uttarakhand',
        tagline: 'River rafting, iconic suspension bridges & yoga cafes',
        tag: 'Adventure',
        imageSlot: 'hrm-2',
      },
      {
        id: 'mussoorie',
        name: 'Mussoorie',
        region: 'uttarakhand',
        tagline: 'Queen of Hills, Kempty Falls & misty Doon views',
        tag: 'Scenic',
        imageSlot: 'hrm-4',
      },
      {
        id: 'kedarnath-badrinath',
        name: 'Kedarnath & Badrinath (Do Dham)',
        region: 'uttarakhand',
        tagline: 'Holiest Himalayan shrines in the Garhwal peaks',
        tag: 'Pilgrimage',
        imageSlot: 'kb-1',
        defaultDeparture: 'haridwar', // Auto-switches departure default to Haridwar
        seasonalAdvisory: {
          affectedMonths: [11, 12, 1, 2, 3, 4], // Nov through Apr (Winter temple closure)
          notice: 'Kedarnath and Badrinath temples are usually closed in winter; the yatra season depends on weather and local authorities. Road and temple access depends on weather. We confirm the latest status before you pay.',
        },
      },
    ],
  },
];

export interface DepartureOption {
  id: string;
  label: string;
  helperText?: string;
}

export const DEPARTURE_OPTIONS: DepartureOption[] = [
  { id: 'delhi', label: 'Delhi' },
  { id: 'chandigarh', label: 'Chandigarh' },
  { id: 'haridwar', label: 'Haridwar' },
  { id: 'other', label: 'Other', helperText: 'We will confirm availability and price.' },
];

/**
 * Returns departure options ordered according to selected destinations.
 * If Kedarnath & Badrinath is selected, Haridwar is placed first.
 */
export function getOrderedDepartures(selectedDestIds: string[]): DepartureOption[] {
  const isDoDhamSelected = selectedDestIds.includes('kedarnath-badrinath');
  if (isDoDhamSelected) {
    const haridwar = DEPARTURE_OPTIONS.find(d => d.id === 'haridwar')!;
    const others = DEPARTURE_OPTIONS.filter(d => d.id !== 'haridwar');
    return [haridwar, ...others];
  }
  return DEPARTURE_OPTIONS;
}

/**
 * Checks if any chosen destination has a seasonal advisory for the chosen travel month.
 */
export function checkSeasonalNotice(selectedDestIds: string[], travelDate?: string): string | null {
  // If travel date provided, parse month (1-12), else check if any winter-bound place selected
  let month = travelDate ? new Date(travelDate).getMonth() + 1 : null;
  // If no date chosen yet or invalid, default to current month for live preview
  if (!month || isNaN(month)) {
    month = new Date().getMonth() + 1;
  }

  const allDestinations = REGIONS.flatMap(r => r.destinations);
  for (const destId of selectedDestIds) {
    const dest = allDestinations.find(d => d.id === destId);
    if (dest?.seasonalAdvisory && dest.seasonalAdvisory.affectedMonths.includes(month)) {
      return dest.seasonalAdvisory.notice;
    }
  }
  return null;
}
