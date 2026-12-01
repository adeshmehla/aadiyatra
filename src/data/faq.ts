import { SITE_CONFIG } from '../config/site';

export type FaqCategory = 'all' | 'destination-roads' | 'hotels' | 'pricing-payment' | 'safety-support';

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  question: string;
  subtitle?: string;
  answer: string;
  highlights?: string[];
  promptForAi: string;
}

export const FAQ_CATEGORIES: { id: FaqCategory; label: string }[] = [
  { id: 'all', label: 'All questions' },
  { id: 'destination-roads', label: 'Where & road status' },
  { id: 'hotels', label: 'Hotels & reality' },
  { id: 'pricing-payment', label: 'Pricing & half payment' },
  { id: 'safety-support', label: 'Driver & emergency' },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'kahan-jaana-chahiye',
    category: 'destination-roads',
    question: 'Kahan jaana chahiye? (Which destination suits my group & days?)',
    subtitle: 'Choosing between Shimla, Manali, Kasol, Dharamshala, Spiti or Uttarakhand',
    answer:
      'If this is your first Himalayan family or couple trip (5–7 days), Shimla & Manali offers smooth highways and varied viewpoints. For relaxed scenic valleys and cafes, pick Kasol + Old Manali or Dharamshala + Khajjiar. For short 3–4 day breaks, choose Shimla, Manali, or Rishikesh & Mussoorie. Spiti Valley (8–9 days) and Kedarnath–Badrinath are best suited for specific open-season windows.',
    highlights: [
      'Families & first-timers: Shimla & Manali (6N/7D)',
      'Friends & scenic cafes: Manali & Kasol (5N/6D)',
      'Short weekend break: Shimla, Manali or Rishikesh (3N/4D)',
    ],
    promptForAi: 'Kahan jaana chahiye? Help me choose the best destination for my trip.',
  },
  {
    id: 'kab-jaana-chahiye',
    category: 'destination-roads',
    question: 'Kab jaana chahiye? (Which month is best for weather & snow?)',
    subtitle: 'Honest season-by-season reality across hills',
    answer:
      'March to June brings pleasant daytime weather (15–25°C) with snow lingering around Solang top and Rohtang. September to November gives crisp blue skies and clear peaks after monsoon settles. December to February is snow season in Shimla, Kufri, Manali, and Mussoorie—while July–August brings lush greenery alongside occasional monsoon highway delays.',
    highlights: [
      'Best overall clarity: Mar–Jun & Sep–Nov',
      'Fresh snow experience: Late Dec–Feb (Shimla, Kufri, Manali)',
      'Monsoon caution (Jul–Aug): Expect extra travel buffer time',
    ],
    promptForAi: 'Kab jaana chahiye? Tell me the best month based on weather and snow.',
  },
  {
    id: 'road-khuli-hogi',
    category: 'destination-roads',
    question: 'Road khuli hogi ya nhi? (Will roads & passes be open on my dates?)',
    subtitle: 'Live BRO status checks before you confirm',
    answer:
      'Shimla, Manali town, Kasol, Dharamshala, Haridwar, Rishikesh, and Mussoorie remain open almost all year, barring rare heavy snowfall or monsoon clearance hours. High-altitude routes—Spiti Valley (via Manali/Kunzum Pass), Rohtang Pass, and Kedarnath/Badrinath shrines—stay closed from November to April. We verify live local & BRO road conditions before collecting any booking deposit.',
    highlights: [
      'Shimla, Manali town & Mussoorie: Open year-round',
      'Spiti (Kunzum) & Kedarnath/Badrinath: Closed Nov–Apr',
      'Pre-booking verification: We confirm live highway status before payment',
    ],
    promptForAi: 'Road khuli hogi ya nhi? Check seasonal road closures for my dates.',
  },
  {
    id: 'hotel-asli-me-kaisa-hoga',
    category: 'hotels',
    question: 'Hotel asli me kaisa hoga? (Will the rooms match the photos?)',
    subtitle: 'Exact named stays instead of vague "3-star equivalent" guesses',
    answer:
      'You never book a blind category with AadiYatra. Every package page lets you pick your exact named hotel and room tier (Comfort, Premium, or Luxury). Before you pay an advance, our coordinator sends recent unedited room, bathroom, and balcony-view photos on WhatsApp and confirms winter heater and geyser availability.',
    highlights: [
      'Choose exact named properties while customising',
      'Unedited room & washroom photos shared on WhatsApp before deposit',
      'Zero last-minute downgrade policy',
    ],
    promptForAi: 'Hotel asli me kaisa hoga? How do you guarantee real hotel quality?',
  },
  {
    id: 'any-other-cost',
    category: 'pricing-payment',
    question: 'Is there any other cost after package price?',
    subtitle: 'Transparent inclusions vs out-of-pocket expenses',
    answer:
      'Zero hidden transport surprises: fuel, interstate mountain permits, green tax, highway tolls, parking fees, and driver night stays are included inside your quoted cab/package total. You only pay separately for lunches, personal café bills, optional adventure tickets (paragliding/rafting unless added), Rohtang NGT permit if added on spot, and room heaters if charged directly by heritage properties.',
    highlights: [
      'Included: Fuel, tolls, parking, state taxes & driver night allowance',
      'Optional add-ons: Rafting, paragliding & Rohtang permit shown upfront',
      'Meals: Transparent choice of Room Only, Breakfast (CP), or Breakfast + Dinner (MAP)',
    ],
    promptForAi: 'Is there any other cost after package price? Explain exclusions clearly.',
  },
  {
    id: 'half-payment-split',
    category: 'pricing-payment',
    question: 'Should I be able to pay half in starting and half in mid of trip?',
    subtitle: 'Milestone-based payment comfort',
    answer:
      'Yes. We never ask for 100% payment upfront before you travel. You pay a small booking advance (typically 20%–30%) to lock your exact hotel rooms and cab, complete up to 50% on Day 1 pickup/hotel check-in, and pay the remaining half mid-trip (around Day 2–3) once you have met your driver and checked your stays firsthand.',
    highlights: [
      'Booking advance: ~20%–30% to lock rooms & cab',
      'First milestone: Up to 50% upon Day 1 arrival / check-in',
      'Remaining balance: Mid-trip (Day 2–3) after verifying everything',
    ],
    promptForAi: 'Should I be able to pay half in starting and half in mid of trip?',
  },
  {
    id: 'trust-driver',
    category: 'safety-support',
    question: 'Should I trust the driver? Is it safe for couples, families & solo women?',
    subtitle: 'Hill-certified drivers & advance identity sharing',
    answer:
      'Every cab is operated by a verified mountain driver with 5+ years of Himachal and Uttarakhand hill-driving experience, valid commercial mountain permits, and Aadhaar/KYC verified on our records. We share your driver’s full name, phone number, photo, and vehicle registration 24 hours before pickup so you know exactly who is meeting you.',
    highlights: [
      'Verified hill-road drivers (5+ yrs mountain experience)',
      'Driver name, phone & cab plate sent 24h before departure',
      'Zero-tolerance policy for rash driving or unscheduled detours',
    ],
    promptForAi: 'Should I trust on driver? How does AadiYatra verify safety?',
  },
  {
    id: 'koi-dikkat-hui-toh',
    category: 'safety-support',
    question: 'Koi dikkat hui toh? (What if the cab breaks down or a hotel has an issue?)',
    subtitle: 'Local partner backup across Himachal & Uttarakhand',
    answer:
      'Because local partner fleets across Chandigarh, Shimla, Manali, Dharamshala, and Dehradun/Haridwar operate our trips, you are never stranded. If a vehicle faces a mechanical snag, we dispatch a backup cab from the nearest hub. If a checked-in room has a hygiene, heating, or category issue, call your coordinator immediately and we resolve or upgrade/shift your stay on priority.',
    highlights: [
      'Partner backup hubs in Chandigarh, Shimla, Manali & Haridwar',
      'Replacement vehicle guarantee in case of breakdown',
      'Immediate coordinator intervention for hotel mismatches',
    ],
    promptForAi: 'Koi dikkat hui toh? What backup support do I get during the trip?',
  },
  {
    id: 'emergency-number',
    category: 'safety-support',
    question: 'Which number can I call in an emergency?',
    subtitle: 'Direct 24x7 active-trip coordinator & national backups',
    answer: `For active travellers on tour, our emergency & trip coordinator helpline ${SITE_CONFIG.displayPhone} (Call & WhatsApp) stays reachable 24x7. Before departure, we also share your local route supervisor's direct contact. For medical or highway emergencies anywhere in Himachal or Uttarakhand, national emergency helpline 112 and ambulance 108 operate across all districts.`,
    highlights: [
      `24x7 Active-Trip Helpline & WhatsApp: ${SITE_CONFIG.displayPhone}`,
      `Planning Desk Hours: ${SITE_CONFIG.operatingHours}`,
      'National Highway Police & Ambulance: 112 / 108',
    ],
    promptForAi: 'Which number can I call in emergency during my trip?',
  },
];
