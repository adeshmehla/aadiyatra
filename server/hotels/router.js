/**
 * HTTP Router for Public Hotel Views, Server Hotel Pricing, and Admin Hotel Management
 * Mounted via api/hotels-api.js (Vercel), server.js (Node), and vite.config.ts (Vite dev/preview).
 */

import {
  adminCreateHotel,
  adminListHotels,
  adminReorderImages,
  adminResolvePendingChanges,
  adminResolveRateChange,
  adminReviewHotel,
  adminUpdateHotel,
  adminUpdateOrModerateImage,
  adminUploadHotelImage,
  calculatePublicHotelPrice,
  getPublicHotelBySlug,
  listPublicHotels,
  verifySupabaseAdmin,
} from './store.js';

export async function handleHotelsRoute({ method, url, headers, body }) {
  const [rawPath, rawQuery = ''] = String(url || '').split('?');
  const urlPath = rawPath.replace(/\/+$/, '') || '/';
  const query = new URLSearchParams(rawQuery);

  // ── 1. PUBLIC ENDPOINTS (NO SUPPLIER RATES OR PRIVATE DATA) ─────────────────
  if (urlPath === '/api/hotels/public' && method === 'GET') {
    const res = await listPublicHotels({
      destination: query.get('destination') || '',
    });
    return { status: 200, payload: res };
  }

  const publicSlugMatch = urlPath.match(/^\/api\/hotels\/public\/([^/]+)$/);
  if (publicSlugMatch && method === 'GET') {
    const res = await getPublicHotelBySlug(publicSlugMatch[1]);
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 200, payload: { hotel: res.hotel } };
  }

  // ── 2. SERVER-SIDE STAY PRICING ENDPOINT ────────────────────────────────────
  if (urlPath === '/api/hotel-price' && method === 'POST') {
    const res = await calculatePublicHotelPrice(body || {});
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 200, payload: res.pricing };
  }

  // ── 3. ADMIN HOTEL MANAGEMENT (STRICT SUPABASE JWT + PROFILES.ROLE CHECK) ───
  if (urlPath.startsWith('/api/admin/hotels')) {
    const adminCheck = await verifySupabaseAdmin(headers);
    if (!adminCheck.ok) {
      return { status: adminCheck.status, payload: { error: adminCheck.error } };
    }
    const adminUser = adminCheck.user;

    if (urlPath === '/api/admin/hotels/session' && method === 'GET') {
      return {
        status: 200,
        payload: {
          ok: true,
          role: adminCheck.profile.role,
          email: adminUser.email || null,
        },
      };
    }

    if (urlPath === '/api/admin/hotels' && method === 'GET') {
      const res = await adminListHotels({
        destination: query.get('destination') || 'ALL',
        status: query.get('status') || 'ALL',
        search: query.get('search') || '',
      });
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: res };
    }

    if (urlPath === '/api/admin/hotels' && method === 'POST') {
      const res = await adminCreateHotel(adminUser, body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 201, payload: { hotel: res.hotel } };
    }

    const reviewMatch = urlPath.match(/^\/api\/admin\/hotels\/([^/]+)\/review$/);
    if (reviewMatch && method === 'POST') {
      const res = await adminReviewHotel(adminUser, reviewMatch[1], body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: res };
    }

    const pendingMatch = urlPath.match(/^\/api\/admin\/hotels\/([^/]+)\/pending-changes$/);
    if (pendingMatch && method === 'POST') {
      const res = await adminResolvePendingChanges(adminUser, pendingMatch[1], body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: res };
    }

    const rateChangeMatch = urlPath.match(/^\/api\/admin\/hotels\/rate-changes\/([^/]+)$/);
    if (rateChangeMatch && method === 'POST') {
      const res = await adminResolveRateChange(adminUser, rateChangeMatch[1], body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: res };
    }

    const reorderMatch = urlPath.match(/^\/api\/admin\/hotels\/([^/]+)\/images\/reorder$/);
    if (reorderMatch && method === 'POST') {
      const res = await adminReorderImages(adminUser, reorderMatch[1], body?.orderedIds);
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: res };
    }

    const imageModMatch = urlPath.match(/^\/api\/admin\/hotels\/([^/]+)\/images\/([^/]+)$/);
    if (imageModMatch && method === 'PATCH') {
      const res = await adminUpdateOrModerateImage(
        adminUser,
        imageModMatch[1],
        imageModMatch[2],
        body || {}
      );
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: res };
    }

    const imagesUploadMatch = urlPath.match(/^\/api\/admin\/hotels\/([^/]+)\/images$/);
    if (imagesUploadMatch && method === 'POST') {
      const res = await adminUploadHotelImage(adminUser, imagesUploadMatch[1], body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 201, payload: res };
    }

    const hotelIdMatch = urlPath.match(/^\/api\/admin\/hotels\/([^/]+)$/);
    if (hotelIdMatch && method === 'PATCH') {
      const res = await adminUpdateHotel(adminUser, hotelIdMatch[1], body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: { hotel: res.hotel } };
    }
  }

  return null;
}
