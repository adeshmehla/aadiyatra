export type JourneyType = 'one-way' | 'round-trip';
export type VehicleCategoryId = 'hatchback' | 'sedan' | 'suv' | 'premium-suv' | 'tempo';

export type BookingStatus =
  | 'Request Received'
  | 'Under Verification'
  | 'Awaiting Customer Approval'
  | 'Confirmed'
  | 'Driver Assigned'
  | 'Completed'
  | 'Cancelled'
  | 'Rejected';

export interface PublicVehicleCategory {
  id: VehicleCategoryId;
  categoryName: string;
  exampleClassNote: string;
  passengerCapacity: number;
  luggageCapacity: string;
  acInfo: string;
  suitableFor: string;
  extraKmRate?: number;
  highAltitudeReady?: boolean;
  image: string;
  slides?: { src: string; modelLabel: string }[];
}

export interface CabHub {
  id: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  type: 'pickup' | 'destination' | 'both';
}

export interface PresetRouteSummary {
  id: string;
  from: string;
  to: string;
  oneWayDistanceKm: number;
  estimatedDurationText: string;
  defaultStops: string[];
  routeNote: string;
}

export interface CabBookingDraft {
  journeyType: JourneyType;
  pickup: string;
  destination: string;
  travelDate: string;
  returnDate: string;
  pickupTime: string;
  adults: number;
  children: number;
  vehicleId: VehicleCategoryId;
  specialNotes: string;
}

export interface EstimateBreakdownItem {
  label: string;
  amount: number;
  included: boolean;
}

export interface ServerCabEstimate {
  valid: boolean;
  requiresOpsQuote: boolean;
  isDemoTariff?: boolean;
  journeyType: JourneyType;
  pickup: string;
  destination: string;
  travelDate: string;
  returnDate?: string;
  tripDays: number;
  adults: number;
  children: number;
  totalPassengers: number;
  vehicle: PublicVehicleCategory;
  estimatedDistanceKm: number | null;
  oneWayDistanceKm?: number;
  estimatedDurationText: string;
  defaultStops: string[];
  routeNote: string;
  seasonalAdvisory?: string | null;
  requiresHighClearance?: boolean;
  kmPolicy?: {
    includedKm: number | null;
    minKmPerDay: number;
    extraKmRate: number;
    summary: string;
  };
  coordinates?: { pickup: CabHub; destination: CabHub } | null;
  pricing: {
    totalFare: number;
    currency: string;
    breakdown: EstimateBreakdownItem[];
    includedItems: string[];
    excludedItems: string[];
  } | null;
}

export interface CustomerBookingRecord {
  id: string;
  referenceId: string;
  customerId: string;
  customerDetails: {
    name: string;
    phone: string;
    email: string;
    phoneVerified?: boolean;
  };
  journeyType: JourneyType;
  pickup: string;
  destination: string;
  travelDate: string;
  returnDate: string | null;
  pickupTime: string;
  tripDays: number;
  adults: number;
  children: number;
  totalPassengers: number;
  vehicleCategoryId: VehicleCategoryId;
  vehicleCategoryName: string;
  routeInfo: {
    estimatedDistanceKm: number | null;
    estimatedDurationText: string;
    routeNote: string;
    coordinates?: { pickup: CabHub; destination: CabHub } | null;
  };
  agreedStops: string[];
  specialNotes: string;
  quotedPricing: {
    requiresOpsQuote?: boolean;
    isDemoTariff?: boolean;
    totalFare: number | null;
    currency: string;
    breakdown: EstimateBreakdownItem[];
    includedItems: string[];
    excludedItems: string[];
  };
  revisedQuotation?: {
    amount: number;
    note: string;
    updatedAt: string;
    approvedAt: string | null;
  } | null;
  paymentStatus: string;
  status: BookingStatus;
  cancellationReason?: string | null;
  cancellationTerms: string;
  driverAssignment: {
    assigned: boolean;
    driverName?: string;
    driverPhone?: string;
    vehicleRegNumber?: string;
    assignedVehicleModel?: string;
    notice: string;
  };
  statusHistory: { status: BookingStatus; timestamp: string; note: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminBookingRecord extends CustomerBookingRecord {
  internalSupplierPricing: {
    supplierCost: number;
    operationalCost: number;
    customerSellingPrice: number;
    marginAmount: number;
  };
  internalNotes: string;
}

const DRAFT_STORAGE_KEY = 'aadiyatra_cab_booking_draft_v1';

export function getMinAllowedDateString(minAdvanceHours = 48): string {
  const minMs = Date.now() + minAdvanceHours * 60 * 60 * 1000;
  const d = new Date(minMs);
  // Step forward to next clean calendar day if pickup is assumed 08:00 AM
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

export function getDefaultCabDraft(minAdvanceHours = 48): CabBookingDraft {
  const travel = new Date();
  travel.setHours(travel.getHours() + Math.max(72, minAdvanceHours + 24));
  const ret = new Date(travel);
  ret.setDate(ret.getDate() + 4);

  return {
    journeyType: 'one-way',
    pickup: 'Delhi',
    destination: 'Manali',
    travelDate: travel.toISOString().split('T')[0],
    returnDate: ret.toISOString().split('T')[0],
    pickupTime: '08:00 AM',
    adults: 2,
    children: 0,
    vehicleId: 'suv',
    specialNotes: '',
  };
}

export function loadCabDraft(minAdvanceHours = 48): CabBookingDraft {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...getDefaultCabDraft(minAdvanceHours), ...parsed };
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultCabDraft(minAdvanceHours);
}

export function saveCabDraft(draft: CabBookingDraft): void {
  try {
    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage errors
  }
}

export function clearCabDraft(): void {
  try {
    sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}
