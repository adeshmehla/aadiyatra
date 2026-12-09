/**
 * Unified Hotel Data-Access Layer (src/lib/hotels.ts)
 * - Reads approved DB hotels from /api/hotels/public (which queries `hotels_public` & `hotel_images_public` with signed URLs).
 * - Never fetches or receives raw `hotel_rates`, `hotels_private`, or `review_note`.
 * - Falls back ONLY to existing demo category stays for destinations that do not yet have approved DB hotels (e.g. Shimla),
 *   visibly marked `isDemo: true`.
 */

import { getHotelsForDestination as getDemoHotelsForDestination, HotelItem as DemoHotelItem } from '../data/hotels';

export interface PublicHotelImage {
  id: string;
  category: 'exterior' | 'room' | 'bathroom' | 'view' | 'common' | 'food' | 'road';
  caption: string | null;
  altText: string | null;
  source: 'aadiyatra-team' | 'hotel-provided' | 'demo';
  takenOn: string | null;
  sortOrder: number;
  url: string | null;
}

export interface PublicHotel {
  id: string;
  slug: string;
  name: string;
  destination: string;
  area: string | null;
  address: string | null;
  location_note: string | null;
  star_rating: string | null; // Populated ONLY when star_verified === true
  property_type: 'hotel' | 'homestay' | 'resort' | 'camp';
  meal_plan_label: string | null;
  meal_plans: string[];
  meal_timings: Record<string, string> | null;
  amenities: string[];
  notes: string[];
  verified_by_team: boolean;
  verified_on: string | null;
  source: 'admin' | 'owner';
  images: PublicHotelImage[];
  isDemo: boolean;
  demoMeta?: {
    comfort: 'comfort' | 'premium' | 'luxury';
    categoryTierLabel: string;
    partnerPoolSummary: string;
    priceDiffPerPerson: number;
    rooms: DemoHotelItem['rooms'];
  };
}

export interface ServerHotelPriceResult {
  status: 'priced' | 'needs_manual_quote' | 'quote_on_request';
  reasonCode?: string;
  message?: string;
  hotelSlug: string;
  hotelName: string;
  destination?: string;
  nights?: number;
  rooms?: number;
  adults?: number;
  children?: number;
  customerStayPrice: number | null;
  currency: 'INR';
  basisConfirmed?: boolean;
  includesTax?: boolean | null;
  validityDatesConfirmed?: boolean;
  priceNotes?: string[];
}

export async function fetchApprovedHotelsByDestination(
  destination: string
): Promise<{ hotels: PublicHotel[]; usesDatabase: boolean; tablesReady: boolean }> {
  const dest = destination.trim().toLowerCase();

  try {
    const res = await fetch(`/api/hotels/public?destination=${encodeURIComponent(dest)}`, {
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      const dbHotels: any[] = Array.isArray(data.hotels) ? data.hotels : [];

      if (dbHotels.length > 0) {
        return {
          usesDatabase: true,
          tablesReady: Boolean(data.tablesReady),
          hotels: dbHotels.map(h => ({
            id: h.id,
            slug: h.slug,
            name: h.name,
            destination: h.destination,
            area: h.area || null,
            address: h.address || null,
            location_note: h.location_note || null,
            star_rating: h.star_rating || null,
            property_type: h.property_type || 'hotel',
            meal_plan_label: h.meal_plan_label || null,
            meal_plans: Array.isArray(h.meal_plans) ? h.meal_plans : [],
            meal_timings: h.meal_timings || null,
            amenities: Array.isArray(h.amenities) ? h.amenities : [],
            notes: Array.isArray(h.notes) ? h.notes : [],
            verified_by_team: Boolean(h.verified_by_team),
            verified_on: h.verified_on || null,
            source: h.source === 'owner' ? 'owner' : 'admin',
            images: Array.isArray(h.images) ? h.images : [],
            isDemo: false,
          })),
        };
      }

      // If destination is Manali and DB is connected & migrated (tablesReady) but has 0 approved hotels
      // (e.g. all suspended), return empty DB list so unapproved/suspended stays are never replaced silently!
      if (data.tablesReady && dest === 'manali') {
        return {
          usesDatabase: true,
          tablesReady: true,
          hotels: [],
        };
      }
    }
  } catch {
    // Fall through cleanly only for non-DB demo destinations
  }

  // Fallback to existing demo stays for non-Manali destinations (visibly marked isDemo: true)
  const demoHotels = getDemoHotelsForDestination(dest).map(d => ({
    id: d.id,
    slug: d.id,
    name: d.name,
    destination: d.destinationId,
    area: d.location,
    address: null,
    location_note: d.partnerPoolSummary,
    star_rating: null, // Unverified demo stay
    property_type: 'hotel' as const,
    meal_plan_label: 'As per selected package meal plan',
    meal_plans: ['breakfast', 'dinner'],
    meal_timings: null,
    amenities: d.amenities,
    notes: [d.description],
    verified_by_team: false,
    verified_on: null,
    source: 'admin' as const,
    images: d.images.map((url, idx) => ({
      id: `${d.id}-img-${idx}`,
      category: 'room' as const,
      caption: 'Representative category preview',
      altText: `${d.categoryTierLabel} photo ${idx + 1}`,
      source: 'demo' as const,
      takenOn: null,
      sortOrder: idx,
      url,
    })),
    isDemo: true,
    demoMeta: {
      comfort: d.comfort,
      categoryTierLabel: d.categoryTierLabel,
      partnerPoolSummary: d.partnerPoolSummary,
      priceDiffPerPerson: d.priceDiffPerPerson,
      rooms: d.rooms,
    },
  }));

  return {
    usesDatabase: false,
    tablesReady: false,
    hotels: demoHotels,
  };
}

export async function fetchAllApprovedDbHotels(): Promise<{
  hotels: PublicHotel[];
  tablesReady: boolean;
}> {
  const res = await fetch('/api/hotels/public', { cache: 'no-store' });
  if (!res.ok) {
    return { hotels: [], tablesReady: false };
  }
  const data = await res.json();
  return {
    tablesReady: Boolean(data.tablesReady),
    hotels: (data.hotels || []).map((h: any) => ({
      ...h,
      isDemo: false,
    })),
  };
}

export async function fetchPublicHotelDetail(slug: string): Promise<PublicHotel | null> {
  const res = await fetch(`/api/hotels/public/${encodeURIComponent(slug)}`, {
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data.hotel) return null;
  return { ...data.hotel, isDemo: false };
}

export async function fetchServerHotelPrice(params: {
  hotelSlug: string;
  nights: number;
  rooms: number;
  adults: number;
  children: number;
  mealPlan: string;
  checkInDate?: string;
}): Promise<ServerHotelPriceResult> {
  const res = await fetch('/api/hotel-price', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Could not calculate stay price.');
  }
  return data;
}
