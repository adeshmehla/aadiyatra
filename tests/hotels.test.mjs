import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { computeServerHotelPrice, HOTEL_MARKUP_RATE } from '../server/hotels/priceEngine.js';
import { detectImageType, MAX_HOTEL_IMAGE_BYTES, sanitizeAndPrepareHotelImage } from '../server/hotels/imageSecurity.js';
import { verifySupabaseAdmin } from '../server/hotels/store.js';
import { handleHotelsRoute } from '../server/hotels/router.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const KOTHI_PARADISE = {
  id: '11111111-1111-1111-1111-111111111111',
  slug: 'the-kothi-paradise',
  name: 'The Kothi Paradise',
  destination: 'manali',
  status: 'approved',
  meal_plan_label: 'Breakfast or Dinner',
  meal_plans: ['breakfast_or_dinner'],
};

const KOTHI_RATES = [
  { id: 'r1', hotel_id: KOTHI_PARADISE.id, rooms: 1, persons: 2, rate_per_person: 1200, season: 'standard', basis_confirmed: false, includes_tax: null, valid_from: null, valid_to: null },
  { id: 'r2', hotel_id: KOTHI_PARADISE.id, rooms: 1, persons: 3, rate_per_person: 900, season: 'standard', basis_confirmed: false, includes_tax: null, valid_from: null, valid_to: null },
];

const ROHTANG_VILLA = {
  id: '33333333-3333-3333-3333-333333333333',
  slug: 'rohtang-villa',
  name: 'Rohtang Villa',
  destination: 'manali',
  status: 'approved',
  meal_plan_label: 'Breakfast - Dinner',
  meal_plans: ['breakfast', 'dinner'],
};

const ROHTANG_RATES = [
  { id: 'r3', hotel_id: ROHTANG_VILLA.id, rooms: 1, persons: 2, rate_per_person: 1250, season: 'standard', basis_confirmed: false, includes_tax: null, valid_from: '2026-12-01', valid_to: '2026-12-31' },
  { id: 'r4', hotel_id: ROHTANG_VILLA.id, rooms: 1, persons: 3, rate_per_person: 1000, season: 'standard', basis_confirmed: false, includes_tax: null, valid_from: '2026-12-01', valid_to: '2026-12-31' },
];

// ── 1. SERVER HOTEL PRICING TESTS ─────────────────────────────────────────────

test('computeServerHotelPrice calculates exact stay price for 1 Room - 2 Persons without leaking raw supplier rates', () => {
  const res = computeServerHotelPrice({
    hotel: KOTHI_PARADISE,
    rates: KOTHI_RATES,
    input: { hotelSlug: 'the-kothi-paradise', nights: 3, rooms: 1, adults: 2, children: 0, mealPlan: 'breakfast_or_dinner' },
    todayDate: '2026-12-09',
  });

  assert.equal(res.valid, true);
  assert.equal(res.status, 200);
  assert.equal(res.payload.status, 'priced');

  // Supplier = 2 * 1200 * 3 = 7200; Customer with 10% markup = 7920 -> rounded to nearest 50 = 7900
  const expected = Math.round((7200 * (1 + HOTEL_MARKUP_RATE)) / 50) * 50;
  assert.equal(res.payload.customerStayPrice, expected);
  assert.equal(res.payload.basisConfirmed, false);

  const jsonPayload = JSON.stringify(res.payload);
  assert.equal(jsonPayload.includes('rate_per_person'), false);
  assert.equal(jsonPayload.includes('supplierTotalCost'), false);
  assert.equal(jsonPayload.includes('7200'), false);
});

test('computeServerHotelPrice splits multi-room occupancy cleanly (5 guests across 2 rooms = 2p + 3p)', () => {
  const res = computeServerHotelPrice({
    hotel: KOTHI_PARADISE,
    rates: KOTHI_RATES,
    input: { hotelSlug: 'the-kothi-paradise', nights: 2, rooms: 2, adults: 4, children: 1 },
    todayDate: '2026-12-09',
  });

  assert.equal(res.valid, true);
  assert.equal(res.payload.status, 'priced');
  // 1 room * 2 * 1200 + 1 room * 3 * 900 = 2400 + 2700 = 5100/night * 2 nights = 10200 supplier
  const expected = Math.round((10200 * (1 + HOTEL_MARKUP_RATE)) / 50) * 50;
  assert.equal(res.payload.customerStayPrice, expected);
});

test('computeServerHotelPrice returns needs_manual_quote for unsupported single-person occupancy on Kothi Paradise', () => {
  const res = computeServerHotelPrice({
    hotel: KOTHI_PARADISE,
    rates: KOTHI_RATES,
    input: { hotelSlug: 'the-kothi-paradise', nights: 2, rooms: 1, adults: 1, children: 0 },
    todayDate: '2026-12-09',
  });

  assert.equal(res.valid, true);
  assert.equal(res.payload.status, 'needs_manual_quote');
  assert.equal(res.payload.reasonCode, 'UNSUPPORTED_OCCUPANCY');
  assert.equal(res.payload.customerStayPrice, null);
});

test('computeServerHotelPrice returns needs_manual_quote when breakfast_dinner is requested on breakfast_or_dinner hotel', () => {
  const res = computeServerHotelPrice({
    hotel: KOTHI_PARADISE,
    rates: KOTHI_RATES,
    input: { hotelSlug: 'the-kothi-paradise', nights: 2, rooms: 1, adults: 2, mealPlan: 'breakfast_dinner' },
    todayDate: '2026-12-09',
  });

  assert.equal(res.valid, true);
  assert.equal(res.payload.status, 'needs_manual_quote');
  assert.equal(res.payload.reasonCode, 'MEAL_PLAN_MISMATCH');
  assert.equal(res.payload.customerStayPrice, null);
});

test('computeServerHotelPrice returns quote_on_request (never 0) when rates are missing or expired', () => {
  const missing = computeServerHotelPrice({
    hotel: ROHTANG_VILLA,
    rates: [],
    input: { hotelSlug: 'rohtang-villa', nights: 2, rooms: 1, adults: 2 },
    todayDate: '2026-12-09',
  });
  assert.equal(missing.valid, true);
  assert.equal(missing.payload.status, 'quote_on_request');
  assert.equal(missing.payload.customerStayPrice, null);

  const expired = computeServerHotelPrice({
    hotel: ROHTANG_VILLA,
    rates: ROHTANG_RATES,
    input: { hotelSlug: 'rohtang-villa', nights: 2, rooms: 1, adults: 2, checkInDate: '2027-02-15' },
    todayDate: '2026-12-09',
  });
  assert.equal(expired.valid, true);
  assert.equal(expired.payload.status, 'quote_on_request');
  assert.equal(expired.payload.reasonCode, 'OUTSIDE_RATE_VALIDITY');
  assert.equal(expired.payload.customerStayPrice, null);
});

test('computeServerHotelPrice rejects negative, zero, decimal, huge, and past-date inputs + unapproved hotels', () => {
  const badCases = [
    { hotelSlug: 'the-kothi-paradise', nights: -1, rooms: 1, adults: 2 },
    { hotelSlug: 'the-kothi-paradise', nights: 2, rooms: 0, adults: 2 },
    { hotelSlug: 'the-kothi-paradise', nights: 2, rooms: 1, adults: 2.5 },
    { hotelSlug: 'the-kothi-paradise', nights: 2, rooms: 25, adults: 2 },
    { hotelSlug: 'the-kothi-paradise', nights: 2, rooms: 1, adults: 2, checkInDate: '2025-01-01' },
  ];

  for (const input of badCases) {
    const res = computeServerHotelPrice({
      hotel: KOTHI_PARADISE,
      rates: KOTHI_RATES,
      input,
      todayDate: '2026-12-09',
    });
    assert.equal(res.valid, false);
    assert.equal(res.status, 400);
  }

  const unapproved = computeServerHotelPrice({
    hotel: { ...KOTHI_PARADISE, status: 'pending_review' },
    rates: KOTHI_RATES,
    input: { hotelSlug: 'the-kothi-paradise', nights: 2, rooms: 1, adults: 2 },
    todayDate: '2026-12-09',
  });
  assert.equal(unapproved.valid, false);
  assert.equal(unapproved.status, 404);
});

// ── 2. IMAGE SECURITY & EXIF STRIPPING TESTS ──────────────────────────────────

test('imageSecurity rejects spoofed SVG/HTML payloads and oversized buffers, strips JPEG APP1 GPS EXIF, and randomizes path', () => {
  const fakeSvg = Buffer.from('<svg onload="alert(1)"></svg>', 'utf8');
  assert.equal(detectImageType(fakeSvg), null);
  const badRes = sanitizeAndPrepareHotelImage({ buffer: fakeSvg, hotelId: KOTHI_PARADISE.id });
  assert.equal(badRes.ok, false);
  assert.equal(badRes.status, 400);

  const oversized = Buffer.alloc(MAX_HOTEL_IMAGE_BYTES + 10, 0xff);
  oversized[1] = 0xd8;
  const bigRes = sanitizeAndPrepareHotelImage({ buffer: oversized, hotelId: KOTHI_PARADISE.id });
  assert.equal(bigRes.ok, false);
  assert.equal(bigRes.status, 400);

  // Build synthetic JPEG: SOI + APP1 (EXIF GPS secret) + SOS + payload + EOI
  const gpsPayload = Buffer.from('Exif\0\0GPS_SECRET_32.2432N', 'ascii');
  const app1Header = Buffer.alloc(4);
  app1Header[0] = 0xff;
  app1Header[1] = 0xe1;
  app1Header.writeUInt16BE(gpsPayload.length + 2, 2);

  const jpegWithExif = Buffer.concat([
    Buffer.from([0xff, 0xd8]), // SOI
    app1Header,
    gpsPayload,
    Buffer.from([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x3f, 0x00]), // SOS
    Buffer.from([0xaa, 0xbb, 0xff, 0xd9]), // scan bytes + EOI
  ]);

  const sanitized = sanitizeAndPrepareHotelImage({
    buffer: jpegWithExif,
    hotelId: KOTHI_PARADISE.id,
  });

  assert.equal(sanitized.ok, true);
  assert.equal(sanitized.ext, 'jpg');
  assert.equal(sanitized.contentType, 'image/jpeg');
  assert.equal(sanitized.buffer.includes(Buffer.from('GPS_SECRET')), false);
  assert.match(sanitized.storagePath, new RegExp(`^${KOTHI_PARADISE.id}/[0-9a-f-]+\\.jpg$`));
});

// ── 3. ADMIN AUTHENTICATION & ROUTE ACCESS TESTS ──────────────────────────────

test('verifySupabaseAdmin and /api/admin/hotels reject missing tokens and non-admin profiles (401/403)', async () => {
  const noAuthRoute = await handleHotelsRoute({
    method: 'GET',
    url: '/api/admin/hotels',
    headers: {},
    body: null,
  });
  assert.equal(noAuthRoute.status, 401);

  const mockSupabaseForRole = role => ({
    auth: {
      async getUser(token) {
        if (token === 'bad-token') return { data: { user: null }, error: { message: 'invalid' } };
        return { data: { user: { id: 'user-123', email: 'test@example.com' } }, error: null };
      },
    },
    from() {
      return {
        select() { return this; },
        eq() { return this; },
        async maybeSingle() {
          return { data: { id: 'user-123', role, full_name: 'Tester', phone: null }, error: null };
        },
      };
    },
  });

  const invalidJwt = await verifySupabaseAdmin(
    { authorization: 'Bearer bad-token' },
    { supabaseClient: mockSupabaseForRole('admin') }
  );
  assert.equal(invalidJwt.ok, false);
  assert.equal(invalidJwt.status, 401);

  const customerAttempt = await verifySupabaseAdmin(
    { authorization: 'Bearer valid-token' },
    { supabaseClient: mockSupabaseForRole('customer') }
  );
  assert.equal(customerAttempt.ok, false);
  assert.equal(customerAttempt.status, 403);

  const ownerAttempt = await verifySupabaseAdmin(
    { authorization: 'Bearer valid-token' },
    { supabaseClient: mockSupabaseForRole('hotel_owner') }
  );
  assert.equal(ownerAttempt.ok, false);
  assert.equal(ownerAttempt.status, 403);

  const adminAttempt = await verifySupabaseAdmin(
    { authorization: 'Bearer valid-token' },
    { supabaseClient: mockSupabaseForRole('admin') }
  );
  assert.equal(adminAttempt.ok, true);
  assert.equal(adminAttempt.profile.role, 'admin');
});

// ── 4. SQL MIGRATION RLS & SECURITY VERIFICATION ──────────────────────────────

test('Supabase migration enforces RLS, hides supplier rates from public views, and sets owner edit guards', () => {
  const sql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/20261209094800_hotels_module.sql'),
    'utf8'
  );

  const protectedTables = [
    'profiles',
    'hotels',
    'hotel_members',
    'hotels_private',
    'hotel_rates',
    'hotel_rate_changes',
    'hotel_images',
    'hotel_booking_requests',
    'audit_log',
  ];

  for (const table of protectedTables) {
    assert.equal(
      sql.includes(`alter table public.${table} enable row level security`),
      true,
      `Missing RLS enable for ${table}`
    );
  }

  // Public views must enforce status = 'approved' and never query hotel_rates or hotels_private
  assert.match(sql, /create or replace view public\.hotels_public as[\s\S]*from public\.hotels[\s\S]*where status = 'approved'/i);
  assert.match(sql, /create or replace view public\.hotel_images_public as[\s\S]*where i\.status = 'approved' and h\.status = 'approved'/i);
  assert.match(sql, /create trigger hotels_owner_guard/i);
  assert.match(sql, /create trigger hotel_booking_requests_owner_guard/i);
  assert.match(sql, /insert into storage\.buckets \(id, name, public\)\s+values \('hotel-photos', 'hotel-photos', false\)/i);
  assert.match(sql, /grant select on public\.hotels_public, public\.hotel_images_public to anon, authenticated/i);
});
