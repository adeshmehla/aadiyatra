/**
 * Shared HTTP Router for Auth, Private Outstation Cab Booking, Package Inquiries, and Admin Operations
 * Reused across Node server.js, Vite dev/preview middleware, and Vercel serverless api/cabs-api.js.
 */

import {
  CAB_HUBS,
  CAB_INCLUDED_ITEMS,
  CAB_EXCLUDED_ITEMS,
  CAB_VEHICLES,
  PRESET_ROUTES,
  calculateServerCabEstimate,
} from './cabConfig.js';
import {
  BOOKING_STATUSES,
  adminUpdateBooking,
  createCabBooking,
  createPackageInquiry,
  getAdminBookings,
  getAdminPackageInquiries,
  updateAdminPackageInquiry,
  getBookingByIdForActor,
  getCabOpsConfig,
  getCustomerBookings,
  getSystemHealthStatus,
  handleCustomerBookingAction,
  updateCabOpsConfig,
} from './store.js';
import { getAdminAlertEmail, sendEmail } from '../notifications/emailService.js';
import { verifySupabaseAdmin, verifySupabaseUser } from '../hotels/store.js';
import { createIpRateLimiter } from '../security/rateLimit.js';

const estimateLimiter = createIpRateLimiter({ name: 'cab_estimate', maxRequests: 60, windowMs: 5 * 60 * 1000 });
const inquiryLimiter = createIpRateLimiter({ name: 'package_inquiry', maxRequests: 10, windowMs: 15 * 60 * 1000 });
const bookingLookupLimiter = createIpRateLimiter({ name: 'booking_lookup', maxRequests: 60, windowMs: 5 * 60 * 1000 });

export function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(payload));
}

export async function handleCabAndAuthRoute(
  { method, url, headers, body },
  { verifyUserFn = verifySupabaseUser, verifyAdminFn = verifySupabaseAdmin } = {}
) {
  const [rawPath, rawQuery = ''] = String(url || '').split('?');
  const urlPath = rawPath.replace(/\/+$/, '') || '/';
  const query = new URLSearchParams(rawQuery);

  // ── 1. PUBLIC CAB CONFIG & SERVER FARE ESTIMATION ───────────────────────────
  if (urlPath === '/api/cabs/config' && method === 'GET') {
    const opsConfig = await getCabOpsConfig();
    return {
      status: 200,
      payload: {
        minAdvanceHours: opsConfig.minAdvanceHours,
        vehicles: CAB_VEHICLES.map(v => ({
          id: v.id,
          categoryName: v.categoryName,
          exampleClassNote: v.exampleClassNote,
          passengerCapacity: v.passengerCapacity,
          luggageCapacity: v.luggageCapacity,
          acInfo: v.acInfo,
          suitableFor: v.suitableFor,
          extraKmRate: v.extraKmRate,
          highAltitudeReady: v.highAltitudeReady,
          image: v.image,
          slides: v.slides || [{ src: v.image, modelLabel: v.categoryName }],
        })),
        hubs: CAB_HUBS,
        presetRoutes: PRESET_ROUTES.map(r => ({
          id: r.id,
          from: r.from,
          to: r.to,
          oneWayDistanceKm: r.oneWayDistanceKm,
          estimatedDurationText: r.estimatedDurationText,
          defaultStops: r.defaultStops,
          routeNote: r.routeNote,
        })),
        includedItems: CAB_INCLUDED_ITEMS,
        excludedItems: CAB_EXCLUDED_ITEMS,
        statuses: BOOKING_STATUSES,
      },
    };
  }

  if (urlPath === '/api/cabs/estimate' && method === 'POST') {
    const rl = estimateLimiter.check(headers);
    if (!rl.allowed) return { status: 429, payload: { error: rl.error } };
    const opsConfig = await getCabOpsConfig();
    const estimate = calculateServerCabEstimate({
      journeyType: body.journeyType,
      pickup: body.pickup,
      destination: body.destination,
      travelDate: body.travelDate,
      returnDate: body.returnDate,
      adults: body.adults,
      children: body.children,
      vehicleId: body.vehicleId,
      minAdvanceHours: opsConfig.minAdvanceHours,
    });

    if (!estimate.valid) {
      return {
        status: 400,
        payload: {
          error: estimate.error,
          code: estimate.code || 'VALIDATION_ERROR',
          minAdvanceHours: opsConfig.minAdvanceHours,
        },
      };
    }

    const { internalCosting: _omit, ...publicEstimate } = estimate;
    return { status: 200, payload: publicEstimate };
  }

  if (urlPath === '/api/cabs/estimates-all' && method === 'POST') {
    const rl = estimateLimiter.check(headers);
    if (!rl.allowed) return { status: 429, payload: { error: rl.error } };
    const opsConfig = await getCabOpsConfig();

    const baseCheck = calculateServerCabEstimate({
      journeyType: body.journeyType,
      pickup: body.pickup,
      destination: body.destination,
      travelDate: body.travelDate,
      returnDate: body.returnDate,
      adults: 1,
      children: 0,
      vehicleId: 'tempo',
      minAdvanceHours: opsConfig.minAdvanceHours,
    });

    if (!baseCheck.valid) {
      return {
        status: 400,
        payload: {
          error: baseCheck.error,
          code: baseCheck.code || 'VALIDATION_ERROR',
          minAdvanceHours: opsConfig.minAdvanceHours,
        },
      };
    }

    const adults = Math.max(1, Number(body.adults) || 1);
    const children = Math.max(0, Number(body.children) || 0);
    const totalPassengers = adults + children;

    const results = CAB_VEHICLES.map(v => {
      const est = calculateServerCabEstimate({
        journeyType: body.journeyType,
        pickup: body.pickup,
        destination: body.destination,
        travelDate: body.travelDate,
        returnDate: body.returnDate,
        adults: 1,
        children: 0,
        vehicleId: v.id,
        minAdvanceHours: opsConfig.minAdvanceHours,
      });

      const { internalCosting: _omit, ...publicEst } = est;
      return {
        ...publicEst,
        adults,
        children,
        totalPassengers,
        fitsParty: totalPassengers <= v.passengerCapacity,
      };
    });

    return {
      status: 200,
      payload: {
        estimates: results,
        minAdvanceHours: opsConfig.minAdvanceHours,
      },
    };
  }

  // ── 2. TOUR PACKAGE INQUIRIES (CALLBACK + GMAIL ALERT) ──────────────────────
  if (urlPath === '/api/packages/inquiries' && method === 'POST') {
    const rl = inquiryLimiter.check(headers);
    if (!rl.allowed) return { status: 429, payload: { error: rl.error } };
    const res = await createPackageInquiry(body || {});
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 201, payload: { inquiry: res.inquiry, emailResult: res.emailResult } };
  }

  // ── 3. UNIFIED AUTH ENDPOINTS (Supabase Auth) ───────────────────────────────
  if (urlPath === '/api/auth/register' && method === 'POST') {
    return {
      status: 410,
      payload: { error: 'Legacy registration retired. Please create your account on /login.' },
    };
  }

  if (urlPath === '/api/auth/login' && method === 'POST') {
    return {
      status: 410,
      payload: { error: 'Legacy login retired. Please sign in on /login.' },
    };
  }

  if (urlPath === '/api/auth/logout' && method === 'POST') {
    return {
      status: 200,
      payload: { ok: true },
      headers: {
        'Set-Cookie': 'ay_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
      },
    };
  }

  if (urlPath === '/api/auth/me' && method === 'GET') {
    const authRes = await verifyUserFn(headers);
    if (!authRes.ok) return { status: authRes.status, payload: { error: authRes.error } };
    return { status: 200, payload: { user: authRes.user } };
  }

  // ── 4. CUSTOMER CAB BOOKINGS (SUPABASE AUTHENTICATED) ────────────────────────
  if (urlPath === '/api/cabs/bookings' && method === 'POST') {
    const rl = bookingLookupLimiter.check(headers);
    if (!rl.allowed) return { status: 429, payload: { error: rl.error } };
    const authRes = await verifyUserFn(headers);
    if (!authRes.ok) {
      return { status: authRes.status, payload: { error: authRes.error } };
    }
    const res = await createCabBooking({ user: authRes.user, body: body || {} });
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return {
      status: res.duplicate ? 200 : 201,
      payload: { booking: res.booking, duplicate: Boolean(res.duplicate) },
    };
  }

  if (urlPath === '/api/cabs/bookings' && method === 'GET') {
    const rl = bookingLookupLimiter.check(headers);
    if (!rl.allowed) return { status: 429, payload: { error: rl.error } };
    const authRes = await verifyUserFn(headers);
    if (!authRes.ok) {
      return { status: authRes.status, payload: { error: authRes.error } };
    }
    const bookings = await getCustomerBookings(authRes.user.id);
    return { status: 200, payload: { bookings } };
  }

  const bookingActionMatch = urlPath.match(/^\/api\/cabs\/bookings\/([^/]+)\/customer-action$/);
  if (bookingActionMatch && method === 'POST') {
    const authRes = await verifyUserFn(headers);
    if (!authRes.ok) {
      return { status: authRes.status, payload: { error: authRes.error } };
    }
    const res = await handleCustomerBookingAction(bookingActionMatch[1], authRes.user, body || {});
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 200, payload: { booking: res.booking } };
  }

  const singleBookingMatch = urlPath.match(/^\/api\/cabs\/bookings\/([^/]+)$/);
  if (singleBookingMatch && method === 'GET') {
    const rl = bookingLookupLimiter.check(headers);
    if (!rl.allowed) return { status: 429, payload: { error: rl.error } };
    const authRes = await verifyUserFn(headers);
    if (!authRes.ok) {
      return { status: authRes.status, payload: { error: authRes.error } };
    }
    const res = await getBookingByIdForActor(singleBookingMatch[1], authRes.user);
    if (!res.ok) return { status: res.status, payload: { error: res.error } };
    return { status: 200, payload: { booking: res.booking, notifications: res.notifications } };
  }

  // ── 5. UNIFIED ADMIN & OPERATIONS CONSOLE (FAIL-CLOSED: SUPABASE profiles.role === 'admin' ONLY) ──
  if (urlPath.startsWith('/api/admin/cabs')) {
    const sbAdmin = await verifyAdminFn(headers);
    if (!sbAdmin.ok) {
      return { status: sbAdmin.status, payload: { error: sbAdmin.error } };
    }
    const adminActor = { id: sbAdmin.user.id, email: sbAdmin.user.email || 'admin', role: 'admin' };

    if (urlPath === '/api/admin/cabs/status' && method === 'GET') {
      const health = await getSystemHealthStatus();
      return { status: 200, payload: health };
    }

    if (urlPath === '/api/admin/cabs/test-email' && method === 'POST') {
      const recipient = getAdminAlertEmail();
      const result = await sendEmail({
        to: recipient,
        subject: 'AadiYatra Gmail SMTP Test Alert',
        html: '<p>Your free Gmail SMTP integration for AadiYatra booking alerts is working cleanly.</p>',
      });
      return { status: result.sent ? 200 : 400, payload: result };
    }

    if (urlPath === '/api/admin/cabs/bookings' && method === 'GET') {
      const data = await getAdminBookings({
        status: query.get('status') || 'ALL',
        search: query.get('search') || '',
      });
      return { status: 200, payload: data };
    }

    if (urlPath === '/api/admin/cabs/package-inquiries' && method === 'GET') {
      const data = await getAdminPackageInquiries({
        search: query.get('search') || '',
        status: query.get('status') || 'ALL',
      });
      return { status: 200, payload: data };
    }

    const inquiryPatchMatch = urlPath.match(/^\/api\/admin\/cabs\/package-inquiries\/([^/]+)$/);
    if (inquiryPatchMatch && method === 'PATCH') {
      const res = await updateAdminPackageInquiry(inquiryPatchMatch[1], adminActor, body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: { inquiry: res.inquiry } };
    }

    if (urlPath === '/api/admin/cabs/config' && method === 'GET') {
      return { status: 200, payload: { config: await getCabOpsConfig() } };
    }

    if (urlPath === '/api/admin/cabs/config' && method === 'PATCH') {
      const res = await updateCabOpsConfig(body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: { config: res.config } };
    }

    const adminPatchMatch = urlPath.match(/^\/api\/admin\/cabs\/bookings\/([^/]+)$/);
    if (adminPatchMatch && method === 'PATCH') {
      const res = await adminUpdateBooking(adminPatchMatch[1], adminActor, body || {});
      if (!res.ok) return { status: res.status, payload: { error: res.error } };
      return { status: 200, payload: { booking: res.booking } };
    }
  }

  return null;
}
