/**
 * HTTP Router for Public Hotel Views, Server Hotel Pricing, and Admin Hotel Management
 * Mounted via api/hotels-api.js (Vercel), server.js (Node), and vite.config.ts (Vite dev/preview).
 */

import {
  adminCreateHotel,
  adminCreateOrInviteHotelOwner,
  adminListHotelOwners,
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
  submitOwnerHotel,
  verifySupabaseAdmin,
  verifySupabaseHotelOwner,
} from './store.js';
import {
  applyAsPartner,
  deleteOwnerHotelImage,
  getOwnerPortalHotels,
  invitePartnerFromApplication,
  listAdminPartnerApplications,
  saveOwnerHotelStep,
  updateAdminPartnerApplication,
  uploadOwnerHotelImage,
} from './partnersStore.js';
import { createIpRateLimiter } from '../security/rateLimit.js';

const publicHotelsLimiter = createIpRateLimiter({ name: 'public_hotels', maxRequests: 90, windowMs: 5 * 60 * 1000 });
const hotelPriceLimiter = createIpRateLimiter({ name: 'hotel_price', maxRequests: 60, windowMs: 5 * 60 * 1000 });

function getSiteOriginFromHeaders(headers = {}) {
  const origin = headers.origin || headers.Origin;
  if (typeof origin === 'string' && /^https?:\/\//i.test(origin)) {
    return origin.replace(/\/+$/, '');
  }
  const host = headers['x-forwarded-host'] || headers.host || headers.Host || '';
  if (!host) return '';
  const protoRaw = headers['x-forwarded-proto'] || (String(host).includes('localhost') ? 'http' : 'https');
  const proto = String(protoRaw).split(',')[0].trim();
  return `${proto}://${String(host).split(',')[0].trim()}`;
}

export async function handleHotelsRoute({ method, url, headers, body }) {
  const [rawPath, rawQuery = ''] = String(url || '').split('?');
  const urlPath = rawPath.replace(/\/+$/, '') || '/';
  const query = new URLSearchParams(rawQuery);

  // ── 1. PUBLIC ENDPOINTS (NO SUPPLIER RATES OR PRIVATE DATA) ─────────────────
  if (urlPath === '/api/hotels/public' && method === 'GET') {
    const rl = publicHotelsLimiter.check(headers);
    if (!rl.allowed) return { status: 429, payload: { error: rl.error } };
    const res = await listPublicHotels({
      destination: query.get('destination') || '',
    });
    return { status: 200, payload: res };
  }

  const publicSlugMatch = urlPath.match(/^\/api\/hotels\/public\/([^/]+)$/);
  if (publicSlugMatch && method === 'GET') {
    const rl = publicHotelsLimiter.check(headers);
    if (!rl.allowed) return { status: 429, payload: { error: rl.error } };
    const res = await getPublicHotelBySlug(publicSlugMatch[1]);
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 200, payload: { hotel: res.hotel } };
  }

  if (urlPath === '/api/partners/apply' && method === 'POST') {
    const res = await applyAsPartner({
      body: body || {},
      headers: headers || {},
      siteOrigin: getSiteOriginFromHeaders(headers),
    });
    return { status: res.status, payload: res.payload };
  }

  // ── AUTHENTICATED HOTEL PARTNER / OWNER PORTAL ROUTES ──────────────────────
  if (urlPath === '/api/hotels/owner/session' && method === 'GET') {
    const ownerCheck = await verifySupabaseHotelOwner(headers);
    if (!ownerCheck.ok) {
      return { status: ownerCheck.status, payload: { error: ownerCheck.error } };
    }
    return {
      status: 200,
      payload: {
        ok: true,
        role: ownerCheck.profile.role,
        email: ownerCheck.user.email || null,
        fullName: ownerCheck.profile.full_name || null,
      },
    };
  }

  if (urlPath === '/api/hotels/owner/my-hotels' && method === 'GET') {
    const ownerCheck = await verifySupabaseHotelOwner(headers);
    if (!ownerCheck.ok) {
      return { status: ownerCheck.status, payload: { error: ownerCheck.error } };
    }
    const res = await getOwnerPortalHotels(ownerCheck.user);
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 200, payload: res };
  }

  const ownerHotelSaveMatch = urlPath.match(/^\/api\/hotels\/owner\/my-hotels\/([^/]+)$/);
  if (ownerHotelSaveMatch && (method === 'PUT' || method === 'PATCH')) {
    const ownerCheck = await verifySupabaseHotelOwner(headers);
    if (!ownerCheck.ok) {
      return { status: ownerCheck.status, payload: { error: ownerCheck.error } };
    }
    const res = await saveOwnerHotelStep(ownerCheck.user, ownerHotelSaveMatch[1], body || {});
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 200, payload: res };
  }

  const ownerImgUploadMatch = urlPath.match(/^\/api\/hotels\/owner\/my-hotels\/([^/]+)\/images$/);
  if (ownerImgUploadMatch && method === 'POST') {
    const ownerCheck = await verifySupabaseHotelOwner(headers);
    if (!ownerCheck.ok) {
      return { status: ownerCheck.status, payload: { error: ownerCheck.error } };
    }
    const res = await uploadOwnerHotelImage(ownerCheck.user, ownerImgUploadMatch[1], body || {});
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 201, payload: res };
  }

  const ownerImgDeleteMatch = urlPath.match(/^\/api\/hotels\/owner\/my-hotels\/([^/]+)\/images\/([^/]+)$/);
  if (ownerImgDeleteMatch && method === 'DELETE') {
    const ownerCheck = await verifySupabaseHotelOwner(headers);
    if (!ownerCheck.ok) {
      return { status: ownerCheck.status, payload: { error: ownerCheck.error } };
    }
    const res = await deleteOwnerHotelImage(ownerCheck.user, ownerImgDeleteMatch[1], ownerImgDeleteMatch[2]);
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 200, payload: res };
  }

  if (urlPath === '/api/hotels/submit' && method === 'POST') {
    const ownerCheck = await verifySupabaseHotelOwner(headers);
    if (!ownerCheck.ok) {
      return { status: ownerCheck.status, payload: { error: ownerCheck.error } };
    }
    const res = await submitOwnerHotel(ownerCheck.user, body || {});
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 201, payload: res };
  }

  // ── 2. SERVER-SIDE STAY PRICING ENDPOINT ────────────────────────────────────
  if (urlPath === '/api/hotel-price' && method === 'POST') {
    const rl = hotelPriceLimiter.check(headers);
    if (!rl.allowed) return { status: 429, payload: { error: rl.error } };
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

    if (urlPath === '/api/admin/hotels/owners' && method === 'GET') {
      const res = await adminListHotelOwners();
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: res };
    }

    if (urlPath === '/api/admin/hotels/owners' && method === 'POST') {
      const res = await adminCreateOrInviteHotelOwner(adminUser, body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 201, payload: res };
    }

    if (urlPath === '/api/admin/hotels/applications' && method === 'GET') {
      const res = await listAdminPartnerApplications({
        status: query.get('status') || 'ALL',
      });
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: res };
    }

    const appInviteMatch = urlPath.match(/^\/api\/admin\/hotels\/applications\/([^/]+)\/invite$/);
    if (appInviteMatch && method === 'POST') {
      const res = await invitePartnerFromApplication(adminUser, appInviteMatch[1], {
        siteOrigin: getSiteOriginFromHeaders(headers),
      });
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: res };
    }

    const appPatchMatch = urlPath.match(/^\/api\/admin\/hotels\/applications\/([^/]+)$/);
    if (appPatchMatch && method === 'PATCH') {
      const res = await updateAdminPartnerApplication(adminUser, appPatchMatch[1], body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: res };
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
