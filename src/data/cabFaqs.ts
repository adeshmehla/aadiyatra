export interface CabFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const CAB_FAQS: CabFaqItem[] = [
  {
    id: 'private-vs-shared',
    question: 'Is this a private cab or shared cab?',
    answer:
      'Every AadiYatra booking is 100% private. The entire vehicle is reserved exclusively for you and your group — we do not sell shared cabs or individual per-seat tickets.',
  },
  {
    id: 'two-people',
    question: 'Can I book for only two people?',
    answer:
      'Yes. Couples and even solo travellers frequently book a private Sedan or SUV so they travel at their own pace without sharing with strangers.',
  },
  {
    id: 'families-groups',
    question: 'Can families and groups book?',
    answer:
      'Yes. Families can choose a Sedan, SUV, or Premium SUV (Innova category), and larger groups of 7 to 12 travellers can reserve a private 12-seater Tempo Traveller.',
  },
  {
    id: 'one-way',
    question: 'Is one-way booking available?',
    answer:
      'Yes. You can book a dedicated one-way outstation drop (for example, Delhi to Manali or Chandigarh to Shimla). Because hill drivers often return empty, one-way pricing factors return transit transparently upfront.',
  },
  {
    id: 'round-trip',
    question: 'Is round-trip booking available?',
    answer:
      'Yes. Select Round Trip, choose your return date, and keep the private vehicle with you across your journey from pickup until safe drop-off back home.',
  },
  {
    id: 'tolls-included',
    question: 'Are tolls included?',
    answer:
      'Yes. Highway tolls and standard state road entry taxes along your confirmed route are included inside your quoted all-inclusive fare.',
  },
  {
    id: 'driver-charges-included',
    question: 'Are driver charges included?',
    answer:
      'Yes. Driver daily allowance, food, and driver night stays are included inside your quoted total. You never have to calculate separate daily driver bhatta at the end of the trip.',
  },
  {
    id: 'taxes-included',
    question: 'Are taxes included?',
    answer:
      'Yes. Applicable GST (5%) and mandatory state/green taxes for your confirmed corridor are clearly shown in your fare breakdown and included in the total quotation.',
  },
  {
    id: 'additional-charges',
    question: 'Are there any additional charges?',
    answer:
      'Only items explicitly outside the agreed route — such as unscheduled sightseeing detours, special high-altitude permits not selected beforehand (e.g., Rohtang NGT pass), or restricted municipal parking fees — are excluded. If any route change affects price, we ask your approval first.',
  },
  {
    id: 'vehicle-category',
    question: 'Can I select my preferred vehicle category?',
    answer:
      'Yes, you choose between Sedan, SUV, Premium SUV (Innova category), and Tempo Traveller. We confirm the category upfront and allocate an exact verified vehicle during operations verification — we never falsely promise an unallocated registration number beforehand.',
  },
  {
    id: 'how-early',
    question: 'How early should I book?',
    answer:
      'Please book at least 48 hours in advance (configurable by operations for peak season). Same-day, urgent, or instant on-demand bookings are not accepted so our team has time to inspect the vehicle and verify driver credentials.',
  },
  {
    id: 'immediate-confirmation',
    question: 'Is my cab confirmed immediately?',
    answer:
      'No. Submitting a booking request logs your journey under "Request Received". Our operations desk manually verifies supplier availability, mountain road status, and final all-inclusive fare before confirming your booking.',
  },
  {
    id: 'driver-details-timing',
    question: 'When will I receive driver details?',
    answer:
      'Your driver name, phone number, and assigned vehicle registration number appear in your booking details page once your booking is confirmed and a driver is assigned (typically 24 hours before pickup).',
  },
  {
    id: 'driver-vehicle-change',
    question: 'What happens if the driver or vehicle changes?',
    answer:
      'If operational weather, mechanical, or schedule constraints require reassigning a vehicle or driver, operations updates your booking with equal or higher category vehicle details and notifies you before pickup.',
  },
  {
    id: 'cancellation-refund',
    question: 'What is the cancellation and refund policy?',
    answer:
      'Before operations confirms your vehicle, cancelling your request is completely free. Once confirmed: cancellations 7+ days before pickup qualify for a full refund; 48 hours to 7 days before pickup qualify for a 50% refund; cancellations within 48 hours of pickup carry no refund. Confirmed dates for any custom exceptions are finalized by operations.',
  },
  {
    id: 'change-travel-date',
    question: 'Can I change my travel date?',
    answer:
      'Date change requests are subject to supplier and vehicle availability at least 48 hours prior to pickup. If seasonal rates differ, operations shares an updated quotation for your explicit approval before modifying the booking.',
  },
  {
    id: 'add-hotels-later',
    question: 'Can I add hotels or sightseeing later?',
    answer:
      'Yes! You can add a note on your cab request or switch to our customisable Tour Packages at any time. Any sightseeing or stay additions are quoted transparently by operations for your approval before confirmation.',
  },
];
