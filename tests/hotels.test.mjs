import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { computeServerHotelPrice, HOTEL_MARKUP_RATE } from '../server/hotels/priceEngine.js';
import { detectImageType, MAX_HOTEL_IMAGE_BYTES, sanitizeAndPrepareHotelImage } from '../server/hotels/imageSecurity.js';
import {
  adminReviewHotel,
  computeMissingChecklist,
  verifySupabaseAdmin,
  verifySupabaseHotelOwner,
  verifySupabaseUser,
} from '../server/hotels/store.js';
import {
  createCabBooking,
  createSessionToken,
  getBookingByIdForActor,
  handleCustomerBookingAction,
} from '../server/cabs/store.js';
import { evaluateHotelReadiness } from '../server/hotels/readinessConfig.js';
import {
  applyAsPartner,
  invitePartnerFromApplication,
  resetPartnerApplyRateLimits,
} from '../server/hotels/partnersStore.js';
import { PARTNER_REPLY_WINDOW } from '../server/hotels/partnerConfig.js';
import { handleHotelsRoute } from '../server/hotels/router.js';
import { handleCabAndAuthRoute } from '../server/cabs/router.js';
import { createIpRateLimiter, resetAllRateLimiters } from '../server/security/rateLimit.js';
import { createRequestHandler } from '../server.js';
import {
  SECURITY_HEADERS,
  isBlockedSensitivePath,
  getCacheControlHeader,
} from '../server/security/httpSiteSecurity.js';
import { EventEmitter } from 'node:events';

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

  const unauthCabAdmin = await handleCabAndAuthRoute({
    method: 'GET',
    url: '/api/admin/cabs/package-inquiries',
    headers: {},
    body: null,
  });
  assert.equal(unauthCabAdmin.status === 401 || unauthCabAdmin.status === 403, true);

  const unauthHotelSubmit = await handleHotelsRoute({
    method: 'POST',
    url: '/api/hotels/submit',
    headers: {},
    body: { name: 'A', destination: 'manali' },
  });
  assert.equal(unauthHotelSubmit.status, 401);

  const unauthOwnerList = await handleHotelsRoute({
    method: 'GET',
    url: '/api/hotels/owner/my-hotels',
    headers: {},
    body: null,
  });
  assert.equal(unauthOwnerList.status, 401);

  const customerOwnerCheck = await verifySupabaseHotelOwner(
    { authorization: 'Bearer valid-token' },
    { supabaseClient: mockSupabaseForRole('customer') }
  );
  assert.equal(customerOwnerCheck.ok, false);
  assert.equal(customerOwnerCheck.status, 403);

  const hotelOwnerCheck = await verifySupabaseHotelOwner(
    { authorization: 'Bearer valid-token' },
    { supabaseClient: mockSupabaseForRole('hotel_owner') }
  );
  assert.equal(hotelOwnerCheck.ok, true);
  assert.equal(hotelOwnerCheck.profile.role, 'hotel_owner');

  // Legacy HMAC ay_session admin cookie MUST NEVER bypass verifySupabaseAdmin on /api/admin/cabs*
  const legacyOpsToken = createSessionToken({
    id: 'usr-admin-ops',
    email: 'ops@example.com',
    name: 'Legacy Ops',
    phone: '+91 9999999999',
    role: 'admin',
  });
  const legacyCabAdminAttempt = await handleCabAndAuthRoute({
    method: 'GET',
    url: '/api/admin/cabs/bookings',
    headers: { cookie: `ay_session=${encodeURIComponent(legacyOpsToken)}` },
    body: null,
  });
  assert.equal(
    legacyCabAdminAttempt.status === 401 || legacyCabAdminAttempt.status === 503,
    true,
    `Expected 401 or 503 fail-closed status, got ${legacyCabAdminAttempt.status}`
  );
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

// ── 5. PHASE B: PUBLIC PARTNER APPLY, HONEYPOT, RATE LIMIT & INVITE FLOW ─────

function createPartnerApplyMockSupabase({ existingRecentApp = false } = {}) {
  const insertedApps = [];
  const hotelsCreated = [];
  const hotelsPrivateUpserted = [];
  const profilesUpserted = [];
  const membersUpserted = [];
  const auditLogs = [];
  const inviteCalls = [];

  return {
    insertedApps,
    hotelsCreated,
    hotelsPrivateUpserted,
    profilesUpserted,
    membersUpserted,
    auditLogs,
    inviteCalls,
    auth: {
      admin: {
        async inviteUserByEmail(email, opts) {
          inviteCalls.push({ email, opts });
          return { data: { user: { id: 'owner-user-1', email } }, error: null };
        },
        async listUsers() {
          return { data: { users: [] }, error: null };
        },
        async generateLink() {
          return { data: { properties: { action_link: 'https://aadiyatra.in/partner' } }, error: null };
        },
      },
    },
    from(table) {
      if (table === 'partner_applications') {
        return {
          _filters: {},
          select() {
            return this;
          },
          ilike(col, val) {
            this._filters[col] = val;
            return this;
          },
          gte() {
            return this;
          },
          eq(col, val) {
            this._filters[col] = val;
            return this;
          },
          limit() {
            return this;
          },
          async maybeSingle() {
            if (existingRecentApp) {
              return { data: { id: 'app-existing-1' }, error: null };
            }
            if (this._filters.id) {
              const found = insertedApps.find(a => a.id === this._filters.id) || insertedApps[0];
              return { data: found || null, error: null };
            }
            return { data: null, error: null };
          },
          insert(row) {
            const saved = { id: `app-${insertedApps.length + 1}`, created_at: '2026-12-09T12:00:00Z', ...row };
            insertedApps.push(saved);
            return {
              select() {
                return {
                  async single() {
                    return { data: saved, error: null };
                  },
                };
              },
            };
          },
          update(patch) {
            return {
              eq(col, val) {
                const idx = insertedApps.findIndex(a => a[col] === val);
                if (idx >= 0) Object.assign(insertedApps[idx], patch);
                return {
                  select() {
                    return {
                      async single() {
                        return { data: insertedApps[idx] || { id: val, ...patch }, error: null };
                      },
                    };
                  },
                };
              },
            };
          },
        };
      }
      if (table === 'hotels') {
        return {
          select() {
            return {
              eq() {
                return {
                  async maybeSingle() {
                    return { data: null, error: null };
                  },
                };
              },
            };
          },
          insert(row) {
            const saved = { id: `hotel-${hotelsCreated.length + 1}`, ...row };
            hotelsCreated.push(saved);
            return {
              select() {
                return {
                  async single() {
                    return { data: saved, error: null };
                  },
                };
              },
            };
          },
        };
      }
      if (table === 'hotels_private') {
        return {
          async upsert(row) {
            hotelsPrivateUpserted.push(row);
            return { data: row, error: null };
          },
        };
      }
      if (table === 'profiles') {
        return {
          select() {
            return {
              eq() {
                return {
                  async maybeSingle() {
                    return { data: null, error: null };
                  },
                };
              },
            };
          },
          async upsert(row) {
            profilesUpserted.push(row);
            return { data: row, error: null };
          },
        };
      }
      if (table === 'hotel_members') {
        return {
          async upsert(row) {
            membersUpserted.push(row);
            return { data: row, error: null };
          },
        };
      }
      if (table === 'audit_log') {
        return {
          async insert(row) {
            auditLogs.push(row);
            return { data: row, error: null };
          },
        };
      }
      throw new Error(`Unexpected mock table: ${table}`);
    },
  };
}

test('Phase B: /api/partners/apply validates, ignores honeypot silently, rate-limits IPs, blocks duplicate spam, and never enumerates emails', async () => {
  resetPartnerApplyRateLimits();

  // 1. Valid submission succeeds (201), stores row, sends applicant confirmation with PARTNER_REPLY_WINDOW & admin email
  const mockDb1 = createPartnerApplyMockSupabase();
  const emailsSent1 = [];
  const validRes = await applyAsPartner(
    {
      body: {
        hotelName: 'Cedar View Retreat',
        destination: 'manali',
        area: 'Old Manali',
        contactName: 'Vikram Negi',
        phone: '+91 98160 12345',
        email: 'owner.cedar@example.com',
        message: '12 rooms available',
      },
      headers: { 'x-forwarded-for': '203.0.113.10' },
      siteOrigin: 'https://aadiyatra.in',
    },
    {
      supabaseClient: mockDb1,
      sendEmailFn: async msg => {
        emailsSent1.push(msg);
      },
      nowFn: () => 1_700_000_000_000,
    }
  );
  assert.equal(validRes.status, 201);
  assert.equal(validRes.payload.ok, true);
  assert.equal(validRes.payload.replyWindow, PARTNER_REPLY_WINDOW);
  assert.equal(mockDb1.insertedApps.length, 1);
  assert.equal(mockDb1.insertedApps[0].phone, '+91 9816012345');
  assert.equal(emailsSent1.length, 2);
  assert.equal(emailsSent1[0].html.includes(PARTNER_REPLY_WINDOW), true);
  assert.equal(/\[\[[A-Z0-9_]+\]\]/.test(emailsSent1[0].html), false);

  // 2. Invalid Indian mobile returns 400
  const badPhoneRes = await applyAsPartner(
    {
      body: {
        hotelName: 'Pine Crest Stay',
        destination: 'shimla',
        contactName: 'Anita Verma',
        phone: '12345',
        email: 'anita@example.com',
      },
      headers: { 'x-forwarded-for': '203.0.113.11' },
    },
    { supabaseClient: mockDb1, nowFn: () => 1_700_000_001_000 }
  );
  assert.equal(badPhoneRes.status, 400);

  // 3. Honeypot submissions are silently ignored (200 OK, zero DB rows, zero emails)
  const hpEmails = [];
  const hpRes = await applyAsPartner(
    {
      body: {
        hotelName: 'Bot Spam Resort',
        destination: 'manali',
        contactName: 'Spam Bot',
        phone: '9816012345',
        email: 'bot@example.com',
        website: 'https://spam-link.example',
      },
      headers: { 'x-forwarded-for': '203.0.113.12' },
    },
    {
      supabaseClient: mockDb1,
      sendEmailFn: async msg => {
        hpEmails.push(msg);
      },
      nowFn: () => 1_700_000_002_000,
    }
  );
  assert.equal(hpRes.status, 200);
  assert.equal(hpRes.payload.ok, true);
  assert.equal(mockDb1.insertedApps.length, 1); // unchanged
  assert.equal(hpEmails.length, 0);

  // 4. Duplicate email spam from a DIFFERENT IP is blocked (429) WITHOUT revealing whether the email exists
  const dupEmailRes = await applyAsPartner(
    {
      body: {
        hotelName: 'Cedar View Duplicate',
        destination: 'manali',
        contactName: 'Vikram Negi',
        phone: '9816012345',
        email: 'OWNER.CEDAR@example.com',
      },
      headers: { 'x-forwarded-for': '198.51.100.44' },
    },
    { supabaseClient: mockDb1, nowFn: () => 1_700_000_005_000 }
  );
  assert.equal(dupEmailRes.status, 429);
  assert.equal(
    /already exist|already registered|account found|email taken|in database/i.test(dupEmailRes.payload.error),
    false,
    'Error message must never enumerate existing email'
  );

  // 5. DB-backed recent duplicate check from fresh process memory also returns the exact non-enumerating cooldown error
  resetPartnerApplyRateLimits();
  const mockDbExisting = createPartnerApplyMockSupabase({ existingRecentApp: true });
  const dbDupRes = await applyAsPartner(
    {
      body: {
        hotelName: 'Existing Email Check',
        destination: 'manali',
        contactName: 'Test Owner',
        phone: '9816099999',
        email: 'existing@example.com',
      },
      headers: { 'x-forwarded-for': '198.51.100.77' },
    },
    { supabaseClient: mockDbExisting, nowFn: () => 1_700_000_010_000 }
  );
  assert.equal(dbDupRes.status, 429);
  assert.equal(dbDupRes.payload.error, dupEmailRes.payload.error);

  // 6. Per-IP sliding-window rate limit triggers 429 after max requests (even across invalid attempts)
  resetPartnerApplyRateLimits();
  const mockDbRate = createPartnerApplyMockSupabase();
  for (let i = 0; i < 5; i++) {
    await applyAsPartner(
      {
        body: { hotelName: 'x', destination: 'manali', contactName: 'A', phone: '123', email: 'bad' },
        headers: { 'x-forwarded-for': '192.0.2.55' },
      },
      { supabaseClient: mockDbRate, nowFn: () => 1_700_000_020_000 + i }
    );
  }
  const sixthHit = await applyAsPartner(
    {
      body: {
        hotelName: 'Sixth Hotel Attempt',
        destination: 'manali',
        contactName: 'Honest Owner',
        phone: '9816011111',
        email: 'honest@example.com',
      },
      headers: { 'x-forwarded-for': '192.0.2.55' },
    },
    { supabaseClient: mockDbRate, nowFn: () => 1_700_000_020_100 }
  );
  assert.equal(sixthHit.status, 429);
});

test('Phase B: invitePartnerFromApplication creates draft shell, assigns hotel_owner + hotel_members, invites to /partner, and logs audit', async () => {
  const mockDb = createPartnerApplyMockSupabase();
  mockDb.insertedApps.push({
    id: 'app-99',
    hotel_name: 'Deodar Haven',
    destination: 'manali',
    area: 'Vashisht',
    contact_name: 'Suresh Thakur',
    phone: '+91 9816054321',
    email: 'deodar@example.com',
    message: 'Boutique stay',
    status: 'new',
  });

  const emails = [];
  const res = await invitePartnerFromApplication(
    { id: 'admin-1' },
    'app-99',
    { siteOrigin: 'https://aadiyatra.in' },
    {
      supabaseClient: mockDb,
      sendEmailFn: async msg => {
        emails.push(msg);
      },
    }
  );

  assert.equal(res.ok, true);
  assert.equal(mockDb.hotelsCreated.length, 1);
  assert.equal(mockDb.hotelsCreated[0].status, 'draft');
  assert.equal(mockDb.hotelsCreated[0].source, 'owner');
  assert.equal(mockDb.inviteCalls[0].email, 'deodar@example.com');
  assert.equal(mockDb.inviteCalls[0].opts.redirectTo, 'https://aadiyatra.in/partner');
  assert.equal(mockDb.profilesUpserted[0].role, 'hotel_owner');
  assert.equal(mockDb.membersUpserted[0].user_id, 'owner-user-1');
  assert.equal(mockDb.insertedApps[0].status, 'invited');
  assert.equal(mockDb.auditLogs[0].action, 'partner_application_invited');
  assert.equal(emails.length, 1);
  assert.equal(emails[0].html.includes('/partner'), true);
});

test('Phase B: owner portal routes reject unauthenticated callers and customer tokens, and partner_applications RLS blocks anon', async () => {
  const anonGet = await handleHotelsRoute({
    method: 'GET',
    url: '/api/hotels/owner/my-hotels',
    headers: {},
    body: null,
  });
  assert.equal(anonGet.status === 401 || anonGet.status === 503, true);

  const anonApps = await handleHotelsRoute({
    method: 'GET',
    url: '/api/admin/hotels/applications',
    headers: {},
    body: null,
  });
  assert.equal(anonApps.status === 401 || anonApps.status === 503, true);

  const partnerSql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/20261209175500_partners_flow.sql'),
    'utf8'
  );
  assert.match(partnerSql, /alter table public\.partner_applications enable row level security/i);
  assert.equal(/\bto\s+anon\b/i.test(partnerSql), false, 'partner_applications must grant zero policies to anon');
});

// ── 6. PHASE C: ADMIN READINESS GATE, PLAIN LANGUAGE & INQUIRY PIPELINE AUTH ─

function createReadinessReviewMockSupabase({ hotel, rates = [], privateDetails = null, images = [] }) {
  const auditLogs = [];
  const hotelRow = { ...hotel };

  return {
    auditLogs,
    hotelRow,
    from(table) {
      if (table === 'hotels') {
        return {
          select() {
            return {
              eq() {
                return {
                  async maybeSingle() {
                    return { data: hotelRow, error: null };
                  },
                };
              },
            };
          },
          update(patch) {
            return {
              async eq() {
                Object.assign(hotelRow, patch);
                return { error: null };
              },
            };
          },
        };
      }
      if (table === 'hotel_rates') {
        return {
          select() {
            return {
              async eq() {
                return { data: rates, error: null };
              },
            };
          },
        };
      }
      if (table === 'hotels_private') {
        return {
          select() {
            return {
              eq() {
                return {
                  async maybeSingle() {
                    return { data: privateDetails, error: null };
                  },
                };
              },
            };
          },
        };
      }
      if (table === 'hotel_images') {
        return {
          select() {
            return {
              async eq() {
                return { data: images, error: null };
              },
            };
          },
        };
      }
      if (table === 'audit_log') {
        return {
          async insert(row) {
            auditLogs.push(row);
            return { error: null };
          },
        };
      }
      throw new Error(`Unexpected table in readiness mock: ${table}`);
    },
  };
}

test('Phase C: readiness gate blocks new approval when required items are missing unless admin supplies typed overrideReason logged to audit_log', async () => {
  const incompleteDraft = {
    id: 'hotel-draft-1',
    name: 'Cedar Mist Cottage',
    destination: 'manali',
    area: '',
    address: '',
    location_note: '',
    meal_plan_label: '',
    meal_plans: [],
    status: 'pending_review',
  };

  // 1. Missing required items -> approval blocked (400)
  const dbBlocked = createReadinessReviewMockSupabase({
    hotel: incompleteDraft,
    images: [{ id: 'img-1', status: 'approved' }], // < 3 approved photos
  });
  const blockedRes = await adminReviewHotel(
    { id: 'admin-1' },
    incompleteDraft.id,
    { action: 'approve' },
    { supabaseClient: dbBlocked }
  );
  assert.equal(blockedRes.ok, false);
  assert.equal(blockedRes.status, 400);
  assert.equal(dbBlocked.hotelRow.status, 'pending_review');

  // 2. Typed override reason allows approval AND logs hotel_approved_override + overrideReason in audit_log
  const overrideRes = await adminReviewHotel(
    { id: 'admin-1' },
    incompleteDraft.id,
    { action: 'approve', overrideReason: 'Verified via WhatsApp video call; photos arriving tomorrow' },
    { supabaseClient: dbBlocked }
  );
  assert.equal(overrideRes.ok, true);
  assert.equal(overrideRes.overrideUsed, true);
  assert.equal(dbBlocked.hotelRow.status, 'approved');
  assert.equal(dbBlocked.auditLogs[0].action, 'hotel_approved_override');
  assert.equal(
    dbBlocked.auditLogs[0].diff.overrideReason,
    'Verified via WhatsApp video call; photos arriving tomorrow'
  );
  assert.equal(Array.isArray(dbBlocked.auditLogs[0].diff.missingRequired), true);

  // 3. Complete required items approve cleanly without override
  const completeDraft = {
    id: 'hotel-complete-1',
    name: 'Himalayan Pine View',
    destination: 'manali',
    area: 'Nehru Kund',
    address: 'Nehru Kund, Manali',
    location_note: '6 km from Mall Road',
    meal_plan_label: 'Breakfast & Dinner',
    meal_plans: ['breakfast', 'dinner'],
    status: 'pending_review',
  };
  const dbReady = createReadinessReviewMockSupabase({
    hotel: completeDraft,
    images: [
      { id: '1', status: 'approved' },
      { id: '2', status: 'approved' },
      { id: '3', status: 'approved' },
    ],
  });
  const readyRes = await adminReviewHotel(
    { id: 'admin-1' },
    completeDraft.id,
    { action: 'approve' },
    { supabaseClient: dbReady }
  );
  assert.equal(readyRes.ok, true);
  assert.equal(readyRes.overrideUsed, false);
  assert.equal(dbReady.hotelRow.status, 'approved');
  assert.equal(dbReady.auditLogs[0].action, 'hotel_approved');
});

test('Phase C: plain-language checklist never exposes raw DB column names, existing Live Manali stay shows Details missing cleanly, and inquiry PATCH requires admin', async () => {
  const checklist = computeMissingChecklist(
    {
      ...KOTHI_PARADISE,
      area: 'Rohtang Road',
      address: '',
      location_note: 'approx. 12 km',
      amenities: [],
      notes: [],
      verified_by_team: false,
      star_claim: '3 Star',
      star_verified: false,
    },
    { rates: KOTHI_RATES, privateDetails: null, images: [] }
  );
  const joined = checklist.join(' | ');
  assert.equal(/hotels_private|basis_confirmed|includes_tax|valid_from|valid_to/.test(joined), false);

  const readiness = evaluateHotelReadiness(KOTHI_PARADISE, {
    rates: KOTHI_RATES,
    privateDetails: null,
    images: [],
  });
  assert.equal(readiness.canGoLive, false);
  assert.equal(readiness.isComplete, false);
  assert.equal(KOTHI_PARADISE.status, 'approved'); // Remains Live

  const unauthInquiryPatch = await handleCabAndAuthRoute({
    method: 'PATCH',
    url: '/api/admin/cabs/package-inquiries/inq-1',
    headers: {},
    body: { status: 'contacted', adminNotes: 'Called customer' },
  });
  assert.equal(unauthInquiryPatch.status === 401 || unauthInquiryPatch.status === 503, true);
});

// ── 7. PHASE D: UNIFIED SUPABASE AUTH, CAB IDEMPOTENCY, IDOR & ROLE ISOLATION ─

function createCabBookingMockSupabase() {
  const rows = [];
  const notifications = [];

  return {
    rows,
    notifications,
    from(table) {
      if (table === 'aadi_config') {
        return {
          select() {
            return {
              eq() {
                return {
                  async maybeSingle() {
                    return { data: { id: 'cab_ops_config', min_advance_hours: 12 }, error: null };
                  },
                };
              },
            };
          },
        };
      }
      if (table === 'aadi_cab_bookings') {
        return {
          _customerId: null,
          _idemKey: null,
          _orExpr: null,
          select() {
            return this;
          },
          eq(col, val) {
            if (col === 'customer_id') this._customerId = val;
            if (col === 'idempotency_key') this._idemKey = val;
            return this;
          },
          or(expr) {
            this._orExpr = expr;
            return this;
          },
          async maybeSingle() {
            if (this._customerId && this._idemKey) {
              const found = rows.find(
                r => r.customer_id === this._customerId && r.idempotency_key === this._idemKey
              );
              return { data: found || null, error: null };
            }
            if (this._orExpr) {
              const found = rows.find(
                r => this._orExpr.includes(r.id) || this._orExpr.includes(r.reference_id)
              );
              return { data: found || null, error: null };
            }
            return { data: null, error: null };
          },
          async insert(row) {
            rows.push(row);
            return { error: null };
          },
        };
      }
      if (table === 'aadi_notifications') {
        return {
          _bookingId: null,
          _role: null,
          select() {
            return this;
          },
          eq(col, val) {
            if (col === 'booking_id') this._bookingId = val;
            if (col === 'recipient_role') this._role = val;
            return this;
          },
          order() {
            return this;
          },
          async limit() {
            const list = notifications.filter(
              n =>
                (!this._bookingId || n.booking_id === this._bookingId) &&
                (!this._role || n.recipient_role === this._role)
            );
            return { data: list, error: null };
          },
          async insert(entry) {
            notifications.push(entry);
            return { error: null };
          },
        };
      }
      throw new Error(`Unexpected cab mock table: ${table}`);
    },
  };
}

test('Phase D: cab booking idempotency, customer IDOR rejection, and sanitizeBookingForCustomer', async () => {
  const cabDb = createCabBookingMockSupabase();
  const customerA = {
    id: 'sb-user-a',
    email: 'customera@example.com',
    name: 'Customer A',
    phone: '+91 9811111111',
    phoneVerified: true,
    role: 'customer',
  };
  const customerB = {
    id: 'sb-user-b',
    email: 'customerb@example.com',
    name: 'Customer B',
    phone: '+91 9822222222',
    phoneVerified: true,
    role: 'customer',
  };

  const futureDate = new Date(Date.now() + 72 * 3600 * 1000).toISOString().slice(0, 10);
  const bookingPayload = {
    idempotencyKey: 'idem-key-001',
    journeyType: 'one-way',
    pickup: 'Delhi',
    destination: 'Manali',
    travelDate: futureDate,
    adults: 2,
    children: 0,
    vehicleId: 'sedan',
    contactName: 'Customer A',
    contactPhone: '+91 9811111111',
    contactEmail: 'customera@example.com',
  };

  const emailSpy = async () => ({ customer: { sent: false }, admin: { sent: false } });

  // 1. First create inserts exactly 1 row & omits internalSupplierPricing
  const firstRes = await createCabBooking(
    { user: customerA, body: bookingPayload },
    { supabaseClient: cabDb, sendEmailFn: emailSpy }
  );
  assert.equal(firstRes.ok, true);
  assert.equal(Boolean(firstRes.duplicate), false);
  assert.equal(cabDb.rows.length, 1);
  assert.equal(firstRes.booking.internalSupplierPricing, undefined);
  assert.equal(firstRes.booking.internalNotes, undefined);

  // 2. Duplicate replay returns existing booking without inserting a second row
  const replayRes = await createCabBooking(
    { user: customerA, body: bookingPayload },
    { supabaseClient: cabDb, sendEmailFn: emailSpy }
  );
  assert.equal(replayRes.ok, true);
  assert.equal(replayRes.duplicate, true);
  assert.equal(cabDb.rows.length, 1);
  assert.equal(replayRes.booking.id, firstRes.booking.id);

  // 3. Customer A can read own booking
  const ownRead = await getBookingByIdForActor(firstRes.booking.id, customerA, {
    supabaseClient: cabDb,
  });
  assert.equal(ownRead.ok, true);
  assert.equal(ownRead.booking.internalSupplierPricing, undefined);

  // 4. Customer B CANNOT read or act on Customer A's booking (IDOR blocked with 403)
  const idorRead = await getBookingByIdForActor(firstRes.booking.id, customerB, {
    supabaseClient: cabDb,
  });
  assert.equal(idorRead.ok, false);
  assert.equal(idorRead.status, 403);

  const idorMutate = await handleCustomerBookingAction(
    firstRes.booking.id,
    customerB,
    { action: 'cancel', reason: 'Attempted IDOR cancel' },
    { supabaseClient: cabDb }
  );
  assert.equal(idorMutate.ok, false);
  assert.equal(idorMutate.status, 403);
});

test('Phase D: role isolation rejects customer tokens on admin/partner APIs, retires legacy auth routes, and keeps estimator public', async () => {
  // 1. verifySupabaseUser validates customer token while verifySupabaseAdmin & verifySupabaseHotelOwner reject customer (403)
  const customerClient = {
    auth: {
      async getUser() {
        return {
          data: {
            user: {
              id: 'cust-1',
              email: 'traveller@example.com',
              email_confirmed_at: '2026-12-09T10:00:00Z',
              user_metadata: { full_name: 'Traveller One' },
            },
          },
          error: null,
        };
      },
    },
    from() {
      return {
        select() {
          return {
            eq() {
              return {
                async maybeSingle() {
                  return { data: { id: 'cust-1', role: 'customer', full_name: 'Traveller One', phone: '+91 9811111111' }, error: null };
                },
              };
            },
          };
        },
      };
    },
  };

  const userOk = await verifySupabaseUser({ authorization: 'Bearer tok' }, { supabaseClient: customerClient });
  assert.equal(userOk.ok, true);
  assert.equal(userOk.user.role, 'customer');

  const custBlockedAdmin = await handleCabAndAuthRoute(
    { method: 'GET', url: '/api/admin/cabs/bookings', headers: { authorization: 'Bearer tok' }, body: null },
    {
      verifyAdminFn: async headers => verifySupabaseAdmin(headers, { supabaseClient: customerClient }),
    }
  );
  assert.equal(custBlockedAdmin.status, 403);

  const custBlockedOwner = await verifySupabaseHotelOwner(
    { authorization: 'Bearer tok' },
    { supabaseClient: customerClient }
  );
  assert.equal(custBlockedOwner.ok, false);
  assert.equal(custBlockedOwner.status, 403);

  // 2. Unauthenticated bookings endpoints fail closed (401/503)
  const unauthCabList = await handleCabAndAuthRoute({
    method: 'GET',
    url: '/api/cabs/bookings',
    headers: {},
    body: null,
  });
  assert.equal(unauthCabList.status === 401 || unauthCabList.status === 503, true);

  // 3. Legacy password endpoints are retired (410)
  const legacyLogin = await handleCabAndAuthRoute({
    method: 'POST',
    url: '/api/auth/login',
    headers: {},
    body: { email: 'a@example.com', password: 'secret' },
  });
  assert.equal(legacyLogin.status, 410);

  // 4. Public cab estimator remains usable without login
  const futureDate = new Date(Date.now() + 72 * 3600 * 1000).toISOString().slice(0, 10);
  const publicEst = await handleCabAndAuthRoute({
    method: 'POST',
    url: '/api/cabs/estimate',
    headers: {},
    body: {
      journeyType: 'one-way',
      pickup: 'Delhi',
      destination: 'Manali',
      travelDate: futureDate,
      adults: 2,
      children: 0,
      vehicleId: 'sedan',
    },
  });
  assert.equal(publicEst.status, 200);
  assert.equal(publicEst.payload.internalCosting, undefined);
});

// ── 8. PHASE E: RATE LIMITING & CLEANUP VERIFICATION ──────────────────────────

test('Phase E: rate limits protect inquiry/lookup endpoints, and local seed data holds no ops account', async () => {
  resetAllRateLimiters();

  // 1. Package inquiry route triggers 429 on the 11th attempt from same IP
  for (let i = 0; i < 10; i++) {
    await handleCabAndAuthRoute({
      method: 'POST',
      url: '/api/packages/inquiries',
      headers: { 'x-forwarded-for': '198.51.100.88' },
      body: { name: 'A', phone: '123', email: 'bad' }, // triggers validation 400 after limiter
    });
  }
  const blockedInq = await handleCabAndAuthRoute({
    method: 'POST',
    url: '/api/packages/inquiries',
    headers: { 'x-forwarded-for': '198.51.100.88' },
    body: { name: 'Honest User', phone: '9816012345', email: 'u@example.com' },
  });
  assert.equal(blockedInq.status, 429);

  // 2. Unit sliding-window limiter rejects excessive lookup hits cleanly & resets
  const testLimiter = createIpRateLimiter({ name: 'lookup_test', maxRequests: 3, windowMs: 60_000 });
  assert.equal(testLimiter.check({ 'x-forwarded-for': '203.0.113.5' }).allowed, true);
  assert.equal(testLimiter.check({ 'x-forwarded-for': '203.0.113.5' }).allowed, true);
  assert.equal(testLimiter.check({ 'x-forwarded-for': '203.0.113.5' }).allowed, true);
  const fourth = testLimiter.check({ 'x-forwarded-for': '203.0.113.5' });
  assert.equal(fourth.allowed, false);
  assert.equal(fourth.status, 429);
  resetAllRateLimiters();
  assert.equal(testLimiter.check({ 'x-forwarded-for': '203.0.113.5' }).allowed, true);

  // 3. No ops demo account remains seeded in server/db/data.json
  const seedRaw = fs.readFileSync(path.join(ROOT, 'server/db/data.json'), 'utf8');
  assert.equal(seedRaw.includes('ops@aadiyatra.in'), false);
});

// ── 9. RAWAANA INFRASTRUCTURE, SECURITY HEADERS, 404s & SSR/SEO ARTIFACTS ─────

function invokeHandler(handler, { method = 'GET', url = '/', headers = {} } = {}) {
  return new Promise(resolve => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.headers = headers;
    req.socket = { remoteAddress: '198.51.100.77' };

    const chunks = [];
    let statusCode = 200;
    let resHeaders = {};

    const res = {
      writeHead(code, hdrs = {}) {
        statusCode = code;
        resHeaders = Object.fromEntries(
          Object.entries(hdrs).map(([k, v]) => [k.toLowerCase(), String(v)])
        );
      },
      end(data) {
        if (data) chunks.push(Buffer.isBuffer(data) ? data : Buffer.from(String(data)));
        resolve({ status: statusCode, headers: resHeaders, body: Buffer.concat(chunks) });
      },
    };

    handler(req, res);
    if (method === 'GET' || method === 'HEAD') {
      req.emit('end');
    }
  });
}

test('HTTP security: server blocks dotfiles/sensitive paths and unknown routes with real 404 while setting all security headers', async () => {
  const distDir = path.join(ROOT, 'dist');
  const handler = createRequestHandler({ distDir });

  // 1. Sensitive path predicates
  for (const p of ['/.env', '/.env.local', '/.git/config', '/.htpasswd', '/phpinfo.php', '/backup.sql', '/../server.js']) {
    assert.equal(isBlockedSensitivePath(p), true, `${p} should be blocked`);
    const res = await invokeHandler(handler, { url: p });
    assert.equal(res.status, 404, `${p} must return HTTP 404`);
    assert.equal(res.headers['x-robots-tag'], 'noindex');
    assert.ok(res.headers['strict-transport-security']);
    assert.ok(res.headers['content-security-policy']);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-frame-options'], 'SAMEORIGIN');
  }

  // 2. /.well-known/security.txt IS allowed
  assert.equal(isBlockedSensitivePath('/.well-known/security.txt'), false);

  // 3. Unknown routes must return real HTTP 404 (not soft-200 index.html)
  const missingPage = await invokeHandler(handler, { url: '/this-route-does-not-exist-rawaana' });
  assert.equal(missingPage.status, 404);
  assert.equal(missingPage.headers['x-robots-tag'], 'noindex');

  // 4. Health check endpoint works with no-store & security headers
  const health = await invokeHandler(handler, { url: '/api/health' });
  assert.equal(health.status, 200);
  const parsedHealth = JSON.parse(health.body.toString('utf8'));
  assert.equal(parsedHealth.ok, true);
  assert.equal(parsedHealth.service, 'rawaana');
  assert.equal(health.headers['cache-control'], 'no-store');

  // 5. Prerendered home, sitemap, robots, llms, security.txt & dynamic SPA route return 200 with security headers
  if (fs.existsSync(path.join(distDir, 'index.html'))) {
    const home = await invokeHandler(handler, { url: '/', headers: { 'accept-encoding': 'gzip' } });
    assert.equal(home.status, 200);
    assert.equal(home.headers['content-encoding'], 'gzip');
    for (const hKey of Object.keys(SECURITY_HEADERS)) {
      assert.ok(home.headers[hKey.toLowerCase()], `Missing security header: ${hKey}`);
    }

    const secTxt = await invokeHandler(handler, { url: '/.well-known/security.txt' });
    assert.equal(secTxt.status, 200);
    assert.ok(secTxt.body.toString('utf8').includes('contact@rawaana.in'));

    const sitemap = await invokeHandler(handler, { url: '/sitemap.xml' });
    assert.equal(sitemap.status, 200);
    assert.ok(sitemap.headers['content-type'].includes('application/xml'));
    assert.ok(sitemap.body.toString('utf8').includes('https://rawaana.in/package/shimla-manali'));

    const robots = await invokeHandler(handler, { url: '/robots.txt' });
    assert.equal(robots.status, 200);
    assert.ok(robots.body.toString('utf8').includes('Sitemap: https://rawaana.in/sitemap.xml'));

    const adminSpa = await invokeHandler(handler, { url: '/admin' });
    assert.equal(adminSpa.status, 200);
    assert.equal(adminSpa.headers['cache-control'], 'no-store');
  }

  assert.equal(getCacheControlHeader('/assets/app-abc123.js', '.js'), 'public, max-age=31536000, immutable');
  assert.equal(getCacheControlHeader('/images/hero-image.jpg', '.jpg'), 'public, max-age=2592000');
  assert.equal(getCacheControlHeader('/packages', '.html'), 'public, max-age=300, must-revalidate');
});

test('SSR SEO artifacts: dist/index.html & package pages have real H1, canonical, OG tags, and Rawaana NAP without leaked secrets', () => {
  const distIndex = path.join(ROOT, 'dist/index.html');
  const pkgIndex = path.join(ROOT, 'dist/package/shimla-manali/index.html');
  assert.equal(fs.existsSync(distIndex), true, 'dist/index.html must exist after npm run build');
  assert.equal(fs.existsSync(pkgIndex), true, 'dist/package/shimla-manali/index.html must exist');

  const homeHtml = fs.readFileSync(distIndex, 'utf8');
  assert.match(homeHtml, /<h1[^>]*>Your next Himalayan escape starts here\.<\/h1>/i);
  assert.match(homeHtml, /<link rel="canonical" href="https:\/\/rawaana\.in\/"/);
  assert.match(homeHtml, /<meta property="og:title"/);
  assert.match(homeHtml, /\+91 8929960060/);
  assert.match(homeHtml, /contact@rawaana\.in/);
  assert.equal(homeHtml.includes('aadiyatra.in'), false);
  assert.equal(homeHtml.includes('aadiyatra.vercel.app'), false);

  const pkgHtml = fs.readFileSync(pkgIndex, 'utf8');
  assert.match(pkgHtml, /<link rel="canonical" href="https:\/\/rawaana\.in\/package\/shimla-manali"/);
  assert.match(pkgHtml, /"@type":"TouristTrip"/);
  assert.match(pkgHtml, /<h1[^>]*>Shimla &amp; Manali/i);
});
