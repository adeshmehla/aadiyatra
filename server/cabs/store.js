/**
 * Unified Persistent Store + Auth Session Manager + Booking Lifecycle Engine
 * - Uses Supabase PostgreSQL (@supabase/supabase-js) whenever SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY are configured.
 * - Falls back cleanly to local JSON storage (server/db/data.json) if Supabase credentials are unset.
 * - Triggers real Gmail SMTP notifications via server/notifications/emailService.js.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { DEFAULT_MIN_ADVANCE_HOURS, calculateServerCabEstimate } from './cabConfig.js';
import {
  isGmailConfigured,
  getAdminAlertEmail,
  sendCabRequestEmails,
  sendCabStatusUpdateEmail,
  sendPackageInquiryEmails,
} from '../notifications/emailService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB_PATH = path.join(__dirname, '..', 'db', 'data.json');
const TMP_DB_PATH = '/tmp/aadiyatra-cabs-db.json';

export const BOOKING_STATUSES = [
  'Request Received',
  'Under Verification',
  'Awaiting Customer Approval',
  'Confirmed',
  'Driver Assigned',
  'Completed',
  'Cancelled',
  'Rejected',
];

function getSessionSecret() {
  return process.env.AUTH_SECRET || 'aadiyatra-dev-session-secret-change-in-prod';
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = String(storedHash || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

// ── SUPABASE CLIENT & ROW MAPPERS ──────────────────────────────────────────────
function isSupabaseEnabled() {
  return Boolean(
    (process.env.SUPABASE_URL || '').trim() &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  );
}

function getSupabaseClient() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) return null;

  const cacheKey = `${url}:${key.slice(-8)}`;
  if (!globalThis._aadiSupabaseClient || globalThis._aadiSupabaseKey !== cacheKey) {
    globalThis._aadiSupabaseClient = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    globalThis._aadiSupabaseKey = cacheKey;
    globalThis._aadiSupabaseSeeded = false;
  }

  return globalThis._aadiSupabaseClient;
}

async function ensureSupabaseAdminSeeded(supabase) {
  if (globalThis._aadiSupabaseSeeded) return;

  // Ensure default operational config row exists (no default admin account or password seeded)
  const { data: cfg, error: cfgErr } = await supabase
    .from('aadi_config')
    .select('id')
    .eq('id', 'cab_ops_config')
    .maybeSingle();

  if (cfgErr) {
    throw new Error(cfgErr.message);
  }

  if (!cfg) {
    await supabase.from('aadi_config').upsert({
      id: 'cab_ops_config',
      min_advance_hours: DEFAULT_MIN_ADVANCE_HOURS,
    });
  }

  globalThis._aadiSupabaseSeeded = true;
}

function mapUserFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    phoneVerified: Boolean(row.phone_verified),
    role: row.role,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
  };
}

function mapBookingFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    referenceId: row.reference_id,
    idempotencyKey: row.idempotency_key || null,
    customerId: row.customer_id,
    customerDetails: row.customer_details,
    journeyType: row.journey_type,
    pickup: row.pickup,
    destination: row.destination,
    travelDate: row.travel_date,
    returnDate: row.return_date || null,
    pickupTime: row.pickup_time || '08:00 AM',
    tripDays: row.trip_days,
    adults: row.adults,
    children: row.children,
    totalPassengers: row.total_passengers,
    vehicleCategoryId: row.vehicle_category_id,
    vehicleCategoryName: row.vehicle_category_name,
    routeInfo: row.route_info,
    agreedStops: row.agreed_stops || [],
    specialNotes: row.special_notes || '',
    quotedPricing: row.quoted_pricing,
    internalSupplierPricing: row.internal_supplier_pricing,
    revisedQuotation: row.revised_quotation || null,
    paymentStatus: row.payment_status,
    status: row.status,
    driverAssignment: row.driver_assignment || null,
    internalNotes: row.internal_notes || '',
    cancellationReason: row.cancellation_reason || null,
    cancellationTerms: row.cancellation_terms,
    statusHistory: row.status_history || [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBookingToRow(b) {
  return {
    id: b.id,
    reference_id: b.referenceId,
    idempotency_key: b.idempotencyKey || null,
    customer_id: b.customerId,
    customer_details: b.customerDetails,
    journey_type: b.journeyType,
    pickup: b.pickup,
    destination: b.destination,
    travel_date: b.travelDate,
    return_date: b.returnDate || null,
    pickup_time: b.pickupTime || '08:00 AM',
    trip_days: b.tripDays,
    adults: b.adults,
    children: b.children,
    total_passengers: b.totalPassengers,
    vehicle_category_id: b.vehicleCategoryId,
    vehicle_category_name: b.vehicleCategoryName,
    route_info: b.routeInfo,
    agreed_stops: b.agreedStops || [],
    special_notes: b.specialNotes || '',
    quoted_pricing: b.quotedPricing,
    internal_supplier_pricing: b.internalSupplierPricing,
    revised_quotation: b.revisedQuotation || null,
    payment_status: b.paymentStatus,
    status: b.status,
    driver_assignment: b.driverAssignment || null,
    internal_notes: b.internalNotes || '',
    cancellation_reason: b.cancellationReason || null,
    cancellation_terms: b.cancellationTerms,
    status_history: b.statusHistory || [],
    created_at: b.createdAt,
    updated_at: b.updatedAt,
  };
}

function mapNotificationFromRow(row) {
  return {
    id: row.id,
    bookingId: row.booking_id,
    referenceId: row.reference_id,
    recipientRole: row.recipient_role,
    eventType: row.event_type,
    message: row.message,
    emailDelivery: row.email_delivery || null,
    createdAt: row.created_at,
  };
}

// ── LOCAL JSON FALLBACK (WHEN SUPABASE ENV VARS ARE UNSET) ─────────────────────
function getJsonDbPath() {
  const dir = path.dirname(LOCAL_DB_PATH);
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    return LOCAL_DB_PATH;
  } catch {
    return TMP_DB_PATH;
  }
}

function buildInitialJsonDb() {
  return {
    config: {
      minAdvanceHours: DEFAULT_MIN_ADVANCE_HOURS,
      updatedAt: new Date().toISOString(),
    },
    users: [],
    bookings: [],
    notifications: [],
    packageInquiries: [],
  };
}

function readJsonDb() {
  const dbPath = getJsonDbPath();
  if (!fs.existsSync(dbPath)) {
    const initial = buildInitialJsonDb();
    fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2));
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    if (!parsed.config) parsed.config = { minAdvanceHours: DEFAULT_MIN_ADVANCE_HOURS };
    if (!Array.isArray(parsed.users)) parsed.users = buildInitialJsonDb().users;
    if (!Array.isArray(parsed.bookings)) parsed.bookings = [];
    if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
    if (!Array.isArray(parsed.packageInquiries)) parsed.packageInquiries = [];
    return parsed;
  } catch {
    const initial = buildInitialJsonDb();
    fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2));
    return initial;
  }
}

function writeJsonDb(db) {
  fs.writeFileSync(getJsonDbPath(), JSON.stringify(db, null, 2));
}

// ── SYSTEM STATUS DIAGNOSTICS ──────────────────────────────────────────────────
export async function getSystemHealthStatus() {
  const supabaseConfigured = isSupabaseEnabled();
  let supabaseConnected = false;
  let supabaseError = null;

  if (supabaseConfigured) {
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('aadi_config').select('id').limit(1);
      if (error) {
        supabaseError = error.message;
      } else {
        await ensureSupabaseAdminSeeded(supabase);
        supabaseConnected = true;
      }
    } catch (err) {
      supabaseError = err.message;
    }
  }

  return {
    storageMode: supabaseConfigured
      ? supabaseConnected
        ? 'supabase_connected'
        : 'supabase_error'
      : 'local_json_fallback',
    supabaseConfigured,
    supabaseConnected,
    supabaseError,
    gmailConfigured: isGmailConfigured(),
    adminAlertEmail: getAdminAlertEmail() || null,
  };
}

// ── STATELESS SIGNED SESSION TOKENS ────────────────────────────────────────────
export function createSessionToken(user) {
  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export async function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;

  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() > payload.exp) return null;

    let dbUser = null;
    if (isSupabaseEnabled()) {
      const supabase = getSupabaseClient();
      await ensureSupabaseAdminSeeded(supabase);
      const { data: row } = await supabase
        .from('aadi_users')
        .select('*')
        .eq('id', payload.sub)
        .maybeSingle();
      dbUser = mapUserFromRow(row);
    } else {
      const db = readJsonDb();
      dbUser = db.users.find(u => u.id === payload.sub || u.email === payload.email);
    }

    if (dbUser) {
      return {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        phone: dbUser.phone,
        phoneVerified: Boolean(dbUser.phoneVerified),
        role: dbUser.role,
      };
    }

    return {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      phoneVerified: true,
      role: payload.role || 'customer',
    };
  } catch {
    return null;
  }
}

export function extractBearerToken(req) {
  const auth = req.headers?.authorization || req.headers?.Authorization || '';
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookieHeader = req.headers?.cookie || '';
  const match = cookieHeader.match(/(?:^|;\s*)ay_session=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

// ── AUTH OPERATIONS ────────────────────────────────────────────────────────────
export async function registerUser({ name, email, phone, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').trim();
  const cleanPass = String(password || '');

  if (!cleanName || cleanName.length < 2) {
    return { ok: false, status: 400, error: 'Please enter your full name.' };
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, status: 400, error: 'Please enter a valid email address.' };
  }
  if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 10) {
    return { ok: false, status: 400, error: 'Please enter a valid 10-digit mobile number.' };
  }
  if (cleanPass.length < 6) {
    return { ok: false, status: 400, error: 'Password must be at least 6 characters.' };
  }

  const newUser = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    phoneVerified: true,
    role: 'customer',
    passwordHash: hashPassword(cleanPass),
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseEnabled()) {
    const supabase = getSupabaseClient();
    await ensureSupabaseAdminSeeded(supabase);
    const { data: exists } = await supabase
      .from('aadi_users')
      .select('id')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (exists) {
      return { ok: false, status: 409, error: 'An account with this email already exists. Please log in.' };
    }

    const { error } = await supabase.from('aadi_users').insert({
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      phone_verified: true,
      role: 'customer',
      password_hash: newUser.passwordHash,
      created_at: newUser.createdAt,
    });
    if (error) {
      if (error.code === '23505') {
        return { ok: false, status: 409, error: 'An account with this email already exists. Please log in.' };
      }
      return { ok: false, status: 500, error: error.message };
    }
  } else {
    const db = readJsonDb();
    if (db.users.some(u => u.email === cleanEmail)) {
      return { ok: false, status: 409, error: 'An account with this email already exists. Please log in.' };
    }
    db.users.push(newUser);
    writeJsonDb(db);
  }

  const safeUser = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    phone: newUser.phone,
    phoneVerified: newUser.phoneVerified,
    role: newUser.role,
  };

  return { ok: true, user: safeUser, token: createSessionToken(safeUser) };
}

export async function loginUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');

  if (!cleanEmail || !cleanPass) {
    return { ok: false, status: 400, error: 'Email and password are required.' };
  }

  let user = null;
  if (isSupabaseEnabled()) {
    const supabase = getSupabaseClient();
    await ensureSupabaseAdminSeeded(supabase);
    const { data: row, error } = await supabase
      .from('aadi_users')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();
    if (error) return { ok: false, status: 500, error: error.message };
    user = mapUserFromRow(row);
  } else {
    const db = readJsonDb();
    user = db.users.find(u => u.email === cleanEmail);
  }

  if (!user || !verifyPassword(cleanPass, user.passwordHash)) {
    return { ok: false, status: 401, error: 'Invalid email or password.' };
  }

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    phoneVerified: Boolean(user.phoneVerified),
    role: user.role,
  };

  return { ok: true, user: safeUser, token: createSessionToken(safeUser) };
}

// ── CONFIG GET/SET ─────────────────────────────────────────────────────────────
export async function getCabOpsConfig({ supabaseClient = null } = {}) {
  const supabase = supabaseClient || (isSupabaseEnabled() ? getSupabaseClient() : null);
  if (supabase) {
    const { data: row } = await supabase
      .from('aadi_config')
      .select('*')
      .eq('id', 'cab_ops_config')
      .maybeSingle();
    if (row) {
      return { minAdvanceHours: row.min_advance_hours, updatedAt: row.updated_at };
    }
    return { minAdvanceHours: DEFAULT_MIN_ADVANCE_HOURS };
  }
  const db = readJsonDb();
  return db.config;
}

export async function updateCabOpsConfig({ minAdvanceHours }) {
  const hrs = Number(minAdvanceHours);
  if (Number.isNaN(hrs) || hrs < 12 || hrs > 336) {
    return { ok: false, status: 400, error: 'Minimum advance booking hours must be between 12 and 336 hours.' };
  }
  const updatedAt = new Date().toISOString();

  if (isSupabaseEnabled()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('aadi_config').upsert({
      id: 'cab_ops_config',
      min_advance_hours: hrs,
      updated_at: updatedAt,
    });
    if (error) return { ok: false, status: 500, error: error.message };
  } else {
    const db = readJsonDb();
    db.config = { minAdvanceHours: hrs, updatedAt };
    writeJsonDb(db);
  }
  return { ok: true, config: { minAdvanceHours: hrs, updatedAt } };
}

// ── NOTIFICATIONS HELPER ───────────────────────────────────────────────────────
async function saveNotificationEntry(
  { bookingId, referenceId, recipientRole, eventType, message, emailDelivery },
  { supabaseClient = null } = {}
) {
  const entry = {
    id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
    bookingId,
    referenceId,
    recipientRole,
    eventType,
    message,
    emailDelivery: emailDelivery || null,
    createdAt: new Date().toISOString(),
  };

  const supabase = supabaseClient || (isSupabaseEnabled() ? getSupabaseClient() : null);
  if (supabase) {
    await supabase.from('aadi_notifications').insert({
      id: entry.id,
      booking_id: entry.bookingId,
      reference_id: entry.referenceId,
      recipient_role: entry.recipientRole,
      event_type: entry.eventType,
      message: entry.message,
      email_delivery: entry.emailDelivery,
      created_at: entry.createdAt,
    });
  } else {
    const db = readJsonDb();
    db.notifications.unshift(entry);
    writeJsonDb(db);
  }
  return entry;
}

// ── SANITIZATION (NEVER EXPOSE SUPPLIER RATES OR INTERNAL NOTES) ───────────────
export function sanitizeBookingForCustomer(b) {
  const showDriver =
    (b.status === 'Driver Assigned' || b.status === 'Completed') &&
    b.driverAssignment &&
    b.driverAssignment.driverName;

  return {
    id: b.id,
    referenceId: b.referenceId,
    customerId: b.customerId,
    customerDetails: b.customerDetails,
    journeyType: b.journeyType,
    pickup: b.pickup,
    destination: b.destination,
    travelDate: b.travelDate,
    returnDate: b.returnDate,
    pickupTime: b.pickupTime || '08:00 AM',
    tripDays: b.tripDays,
    adults: b.adults,
    children: b.children,
    totalPassengers: b.totalPassengers,
    vehicleCategoryId: b.vehicleCategoryId,
    vehicleCategoryName: b.vehicleCategoryName,
    routeInfo: b.routeInfo,
    agreedStops: b.agreedStops,
    specialNotes: b.specialNotes,
    quotedPricing: b.quotedPricing,
    revisedQuotation: b.revisedQuotation || null,
    paymentStatus: b.paymentStatus,
    status: b.status,
    cancellationReason: b.cancellationReason || null,
    cancellationTerms: b.cancellationTerms,
    driverAssignment: showDriver
      ? {
          assigned: true,
          driverName: b.driverAssignment.driverName,
          driverPhone: b.driverAssignment.driverPhone,
          vehicleRegNumber: b.driverAssignment.vehicleRegNumber,
          assignedVehicleModel: b.driverAssignment.assignedVehicleModel,
          notice: 'Once your booking is confirmed, your assigned driver will contact you before pickup.',
        }
      : {
          assigned: false,
          notice: 'Your driver details will be shared once your vehicle is confirmed and assigned.',
        },
    statusHistory: (b.statusHistory || []).map(h => ({
      status: h.status,
      timestamp: h.timestamp,
      note: h.customerVisibleNote || '',
    })),
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  };
}

// ── CREATE CAB BOOKING REQUEST ─────────────────────────────────────────────────
export async function createCabBooking(
  { user, body },
  { supabaseClient = null, sendEmailFn = null } = {}
) {
  const opsConfig = await getCabOpsConfig({ supabaseClient });
  const minAdvanceHours = opsConfig?.minAdvanceHours ?? DEFAULT_MIN_ADVANCE_HOURS;
  const supabase = supabaseClient || (isSupabaseEnabled() ? getSupabaseClient() : null);

  // Idempotency deduplication
  if (body.idempotencyKey) {
    let existing = null;
    if (supabase) {
      const { data: row } = await supabase
        .from('aadi_cab_bookings')
        .select('*')
        .eq('customer_id', user.id)
        .eq('idempotency_key', body.idempotencyKey)
        .maybeSingle();
      existing = mapBookingFromRow(row);
    } else {
      const db = readJsonDb();
      existing = db.bookings.find(
        b => b.customerId === user.id && b.idempotencyKey === body.idempotencyKey
      );
    }
    if (existing) {
      return { ok: true, duplicate: true, booking: sanitizeBookingForCustomer(existing) };
    }
  }

  const estimate = calculateServerCabEstimate({
    journeyType: body.journeyType,
    pickup: body.pickup,
    destination: body.destination,
    travelDate: body.travelDate,
    returnDate: body.returnDate,
    adults: body.adults,
    children: body.children,
    vehicleId: body.vehicleId,
    minAdvanceHours,
  });

  if (!estimate.valid) {
    return { ok: false, status: 400, error: estimate.error };
  }

  const contactName = String(body.contactName || user.name || '').trim();
  const contactPhone = String(body.contactPhone || user.phone || '').trim();
  const contactEmail = String(body.contactEmail || user.email || '').trim();

  if (!contactName || contactPhone.replace(/\D/g, '').length < 10) {
    return { ok: false, status: 400, error: 'Valid traveller name and 10-digit mobile number are required.' };
  }

  const nowIso = new Date().toISOString();
  const randomCode = crypto.randomBytes(2).toString('hex').toUpperCase();
  const datePart = nowIso.slice(0, 7).replace('-', '');
  const referenceId = `AY-CAB-${datePart}-${randomCode}`;
  const bookingId = `bk-${crypto.randomUUID().slice(0, 10)}`;

  const booking = {
    id: bookingId,
    referenceId,
    idempotencyKey: body.idempotencyKey || null,
    customerId: user.id,
    customerDetails: {
      name: contactName,
      phone: contactPhone,
      email: contactEmail,
      phoneVerified: Boolean(user.phoneVerified),
    },
    journeyType: estimate.journeyType,
    pickup: estimate.pickup,
    destination: estimate.destination,
    travelDate: estimate.travelDate,
    returnDate: estimate.returnDate || null,
    pickupTime: body.pickupTime || '08:00 AM',
    tripDays: estimate.tripDays,
    adults: estimate.adults,
    children: estimate.children,
    totalPassengers: estimate.totalPassengers,
    vehicleCategoryId: estimate.vehicle.id,
    vehicleCategoryName: estimate.vehicle.categoryName,
    routeInfo: {
      estimatedDistanceKm: estimate.estimatedDistanceKm,
      estimatedDurationText: estimate.estimatedDurationText,
      routeNote: estimate.routeNote,
      coordinates: estimate.coordinates || null,
    },
    agreedStops: estimate.defaultStops,
    specialNotes: String(body.specialNotes || '').trim(),
    quotedPricing: estimate.requiresOpsQuote
      ? {
          requiresOpsQuote: true,
          totalFare: null,
          currency: 'INR',
          breakdown: [],
          includedItems: [],
          excludedItems: [],
        }
      : {
          requiresOpsQuote: false,
          isDemoTariff: true,
          totalFare: estimate.pricing.totalFare,
          currency: 'INR',
          breakdown: estimate.pricing.breakdown,
          includedItems: estimate.pricing.includedItems,
          excludedItems: estimate.pricing.excludedItems,
        },
    internalSupplierPricing: estimate.internalCosting
      ? {
          supplierCost: estimate.internalCosting.supplierCost,
          operationalCost: estimate.internalCosting.operationalCost,
          customerSellingPrice: estimate.pricing.totalFare,
          marginAmount:
            estimate.pricing.totalFare -
            estimate.internalCosting.supplierCost -
            estimate.internalCosting.operationalCost,
        }
      : {
          supplierCost: 0,
          operationalCost: 350,
          customerSellingPrice: 0,
          marginAmount: 0,
        },
    revisedQuotation: null,
    paymentStatus: 'Pending Confirmation',
    status: 'Request Received',
    driverAssignment: null,
    internalNotes: '',
    cancellationReason: null,
    cancellationTerms:
      'Free cancellation before vehicle confirmation & deposit. After confirmation: full refund 7+ days before pickup; 50% refund 48h–7 days before pickup; no refund within 48 hours of pickup.',
    statusHistory: [
      {
        status: 'Request Received',
        timestamp: nowIso,
        customerVisibleNote:
          'Your booking request has been logged. Our operations team will verify supplier availability, route conditions, and all-inclusive fare before confirming.',
        actor: 'system',
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (supabase) {
    const { error } = await supabase.from('aadi_cab_bookings').insert(mapBookingToRow(booking));
    if (error) {
      return { ok: false, status: 500, error: error.message };
    }
  } else {
    const db = readJsonDb();
    db.bookings.unshift(booking);
    writeJsonDb(db);
  }

  // Send real Gmail alerts (if configured) and record results
  const emailResult = sendEmailFn ? await sendEmailFn(booking) : await sendCabRequestEmails(booking);

  await saveNotificationEntry(
    {
      bookingId: booking.id,
      referenceId: booking.referenceId,
      recipientRole: 'admin',
      eventType: 'new_booking_request',
      message: `New private ${booking.vehicleCategoryName} request (${booking.pickup} -> ${booking.destination}) from ${contactName}.`,
      emailDelivery: emailResult.admin,
    },
    { supabaseClient: supabase }
  );

  await saveNotificationEntry(
    {
      bookingId: booking.id,
      referenceId: booking.referenceId,
      recipientRole: 'customer',
      eventType: 'request_received',
      message: `Request ${booking.referenceId} received. Pending operations verification before confirmation.`,
      emailDelivery: emailResult.customer,
    },
    { supabaseClient: supabase }
  );

  return { ok: true, booking: sanitizeBookingForCustomer(booking) };
}

export async function getCustomerBookings(userId, { supabaseClient = null } = {}) {
  const supabase = supabaseClient || (isSupabaseEnabled() ? getSupabaseClient() : null);
  if (supabase) {
    const { data: rows, error } = await supabase
      .from('aadi_cab_bookings')
      .select('*')
      .eq('customer_id', userId)
      .order('created_at', { ascending: false });
    if (error) {
      throw new Error(`Supabase error loading bookings: ${error.message}`);
    }
    return (rows || []).map(r => sanitizeBookingForCustomer(mapBookingFromRow(r)));
  }
  const db = readJsonDb();
  return db.bookings.filter(b => b.customerId === userId).map(sanitizeBookingForCustomer);
}

export async function getBookingByIdForActor(bookingId, user, { supabaseClient = null } = {}) {
  let booking = null;
  let relatedNotifications = [];
  const supabase = supabaseClient || (isSupabaseEnabled() ? getSupabaseClient() : null);

  if (supabase) {
    const { data: row } = await supabase
      .from('aadi_cab_bookings')
      .select('*')
      .or(`id.eq.${bookingId},reference_id.eq.${bookingId}`)
      .maybeSingle();

    booking = mapBookingFromRow(row);
    if (!booking) {
      return { ok: false, status: 404, error: 'Booking request not found.' };
    }
    if (booking.customerId !== user.id) {
      return { ok: false, status: 403, error: 'You do not have permission to view this booking.' };
    }

    const { data: nRows } = await supabase
      .from('aadi_notifications')
      .select('*')
      .eq('booking_id', booking.id)
      .eq('recipient_role', 'customer')
      .order('created_at', { ascending: false })
      .limit(15);

    relatedNotifications = (nRows || []).map(mapNotificationFromRow);
  } else {
    const db = readJsonDb();
    booking = db.bookings.find(b => b.id === bookingId || b.referenceId === bookingId);
    if (!booking) {
      return { ok: false, status: 404, error: 'Booking request not found.' };
    }
    if (booking.customerId !== user.id) {
      return { ok: false, status: 403, error: 'You do not have permission to view this booking.' };
    }
    relatedNotifications = db.notifications
      .filter(n => n.bookingId === booking.id && n.recipientRole === 'customer')
      .slice(0, 15);
  }

  return {
    ok: true,
    booking: sanitizeBookingForCustomer(booking),
    notifications: relatedNotifications,
  };
}

export async function handleCustomerBookingAction(
  bookingId,
  user,
  { action, reason },
  { supabaseClient = null } = {}
) {
  let booking = null;
  const supabase = supabaseClient || (isSupabaseEnabled() ? getSupabaseClient() : null);
  if (supabase) {
    const { data: row } = await supabase
      .from('aadi_cab_bookings')
      .select('*')
      .or(`id.eq.${bookingId},reference_id.eq.${bookingId}`)
      .maybeSingle();
    booking = mapBookingFromRow(row);
  } else {
    const db = readJsonDb();
    booking = db.bookings.find(b => b.id === bookingId || b.referenceId === bookingId);
  }

  if (!booking) return { ok: false, status: 404, error: 'Booking not found.' };
  if (booking.customerId !== user.id) {
    return { ok: false, status: 403, error: 'Unauthorized action on booking.' };
  }

  const nowIso = new Date().toISOString();

  if (action === 'approve_revised_quote') {
    if (booking.status !== 'Awaiting Customer Approval' || !booking.revisedQuotation) {
      return { ok: false, status: 400, error: 'No pending quotation requires approval.' };
    }

    const approvedNote = `Customer approved updated quotation of ₹${Number(
      booking.revisedQuotation.amount
    ).toLocaleString('en-IN')}. Booking confirmed.`;

    const nextHistory = [
      ...(booking.statusHistory || []),
      {
        status: 'Confirmed',
        timestamp: nowIso,
        customerVisibleNote: approvedNote,
        actor: user.email,
      },
    ];

    const updatedQuotedPricing = {
      ...booking.quotedPricing,
      requiresOpsQuote: false,
      totalFare: booking.revisedQuotation.amount,
      breakdown: [
        {
          label: `Verified all-inclusive fare (${booking.vehicleCategoryName})`,
          amount: booking.revisedQuotation.amount,
          included: true,
        },
      ],
    };

    const updatedRevisedQuote = {
      ...booking.revisedQuotation,
      approvedAt: nowIso,
    };

    let updatedBooking;
    if (isSupabaseEnabled()) {
      const supabase = getSupabaseClient();
      const { data: row, error } = await supabase
        .from('aadi_cab_bookings')
        .update({
          quoted_pricing: updatedQuotedPricing,
          revised_quotation: updatedRevisedQuote,
          status: 'Confirmed',
          updated_at: nowIso,
          status_history: nextHistory,
        })
        .eq('id', booking.id)
        .select('*')
        .single();
      if (error) return { ok: false, status: 500, error: error.message };
      updatedBooking = mapBookingFromRow(row);
    } else {
      const db = readJsonDb();
      const target = db.bookings.find(b => b.id === booking.id);
      target.quotedPricing = updatedQuotedPricing;
      target.revisedQuotation = updatedRevisedQuote;
      target.status = 'Confirmed';
      target.updatedAt = nowIso;
      target.statusHistory = nextHistory;
      writeJsonDb(db);
      updatedBooking = target;
    }

    const emailRes = await sendCabStatusUpdateEmail({
      booking: updatedBooking,
      eventType: 'customer_approved_quote',
      customerMessage: approvedNote,
    });

    await saveNotificationEntry({
      bookingId: booking.id,
      referenceId: booking.referenceId,
      recipientRole: 'admin',
      eventType: 'booking_confirmation',
      message: `Customer approved revised fare ₹${booking.revisedQuotation.amount} for ${booking.referenceId}.`,
      emailDelivery: emailRes.admin,
    });

    return { ok: true, booking: sanitizeBookingForCustomer(updatedBooking) };
  }

  if (action === 'cancel') {
    if (['Completed', 'Cancelled', 'Rejected'].includes(booking.status)) {
      return { ok: false, status: 400, error: `Booking is already ${booking.status}.` };
    }
    const cleanReason = String(reason || 'Cancelled by customer').trim();
    const cancelNote = `Booking cancelled by customer. Reason: ${cleanReason}`;
    const nextHistory = [
      ...(booking.statusHistory || []),
      {
        status: 'Cancelled',
        timestamp: nowIso,
        customerVisibleNote: cancelNote,
        actor: user.email,
      },
    ];

    let updatedBooking;
    if (isSupabaseEnabled()) {
      const supabase = getSupabaseClient();
      const { data: row, error } = await supabase
        .from('aadi_cab_bookings')
        .update({
          status: 'Cancelled',
          cancellation_reason: cleanReason,
          updated_at: nowIso,
          status_history: nextHistory,
        })
        .eq('id', booking.id)
        .select('*')
        .single();
      if (error) return { ok: false, status: 500, error: error.message };
      updatedBooking = mapBookingFromRow(row);
    } else {
      const db = readJsonDb();
      const target = db.bookings.find(b => b.id === booking.id);
      target.status = 'Cancelled';
      target.cancellationReason = cleanReason;
      target.updatedAt = nowIso;
      target.statusHistory = nextHistory;
      writeJsonDb(db);
      updatedBooking = target;
    }

    const emailRes = await sendCabStatusUpdateEmail({
      booking: updatedBooking,
      eventType: 'customer_cancelled',
      customerMessage: cancelNote,
    });

    await saveNotificationEntry({
      bookingId: booking.id,
      referenceId: booking.referenceId,
      recipientRole: 'admin',
      eventType: 'cancellation',
      message: `Booking ${booking.referenceId} cancelled by customer (${cleanReason}).`,
      emailDelivery: emailRes.admin,
    });

    return { ok: true, booking: sanitizeBookingForCustomer(updatedBooking) };
  }

  return { ok: false, status: 400, error: 'Unsupported action.' };
}

// ── ADMIN OPERATIONS ───────────────────────────────────────────────────────────
export async function getAdminBookings({ status, search }) {
  let list = [];
  let notifications = [];

  if (isSupabaseEnabled()) {
    const supabase = getSupabaseClient();
    let bQuery = supabase
      .from('aadi_cab_bookings')
      .select('*')
      .order('created_at', { ascending: false });

    if (status && status !== 'ALL') {
      bQuery = bQuery.eq('status', status);
    }

    const [{ data: bRows, error: bErr }, { data: nRows, error: nErr }] = await Promise.all([
      bQuery,
      supabase
        .from('aadi_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

    if (bErr) {
      throw new Error(`Supabase error loading admin bookings: ${bErr.message}`);
    }
    if (nErr) {
      console.warn('[Supabase notifications warning]:', nErr.message);
    }

    list = (bRows || []).map(mapBookingFromRow);
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        b =>
          b.referenceId.toLowerCase().includes(q) ||
          b.customerDetails.name.toLowerCase().includes(q) ||
          b.customerDetails.phone.toLowerCase().includes(q) ||
          b.pickup.toLowerCase().includes(q) ||
          b.destination.toLowerCase().includes(q)
      );
    }
    notifications = (nRows || []).map(mapNotificationFromRow);
  } else {
    const db = readJsonDb();
    list = [...db.bookings];
    if (status && status !== 'ALL') {
      list = list.filter(b => b.status === status);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        b =>
          b.referenceId.toLowerCase().includes(q) ||
          b.customerDetails.name.toLowerCase().includes(q) ||
          b.customerDetails.phone.toLowerCase().includes(q) ||
          b.pickup.toLowerCase().includes(q) ||
          b.destination.toLowerCase().includes(q)
      );
    }
    notifications = db.notifications.slice(0, 40);
  }

  return { bookings: list, notifications };
}

const VALID_INQUIRY_STATUSES = ['new', 'contacted', 'quoted', 'booked', 'lost'];

export async function getAdminPackageInquiries({ search, status } = {}) {
  let inquiries = [];
  if (isSupabaseEnabled()) {
    const supabase = getSupabaseClient();
    const { data: rows, error } = await supabase
      .from('aadi_package_inquiries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) {
      throw new Error(`Supabase error loading package inquiries: ${error.message}`);
    }
    inquiries = (rows || []).map(r => ({
      id: r.id,
      packageName: r.package_name,
      durationText: r.duration_text,
      pickupCity: r.pickup_city,
      travelDate: r.travel_date,
      travellersSummary: r.travellers_summary,
      pricePerPerson: r.price_per_person,
      totalPartyPrice: r.total_party_price,
      selectedSummary: r.selected_summary,
      name: r.name,
      phone: r.phone,
      email: r.email,
      specialRequests: r.special_requests,
      status: VALID_INQUIRY_STATUSES.includes(r.status) ? r.status : 'new',
      adminNotes: r.admin_notes || '',
      updatedAt: r.updated_at || r.created_at,
      createdAt: r.created_at,
    }));
  } else {
    const db = readJsonDb();
    inquiries = (db.packageInquiries || []).map(item => ({
      ...item,
      status: VALID_INQUIRY_STATUSES.includes(item.status) ? item.status : 'new',
      adminNotes: item.adminNotes || '',
      updatedAt: item.updatedAt || item.createdAt,
    }));
  }

  if (status && status !== 'ALL') {
    inquiries = inquiries.filter(item => item.status === status);
  }

  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    inquiries = inquiries.filter(
      item =>
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.phone || '').toLowerCase().includes(q) ||
        String(item.email || '').toLowerCase().includes(q) ||
        String(item.packageName || '').toLowerCase().includes(q) ||
        String(item.pickupCity || '').toLowerCase().includes(q)
    );
  }
  return { inquiries };
}

export async function updateAdminPackageInquiry(inquiryId, _adminActor, { status, adminNotes } = {}) {
  const nextStatus = status !== undefined ? String(status).trim().toLowerCase() : undefined;
  if (nextStatus !== undefined && !VALID_INQUIRY_STATUSES.includes(nextStatus)) {
    return { ok: false, status: 400, error: 'Unsupported inquiry status.' };
  }

  const nowIso = new Date().toISOString();

  if (isSupabaseEnabled()) {
    const supabase = getSupabaseClient();
    const patch = { updated_at: nowIso };
    if (nextStatus !== undefined) patch.status = nextStatus;
    if (adminNotes !== undefined) patch.admin_notes = String(adminNotes || '').trim();

    const { data: updated, error } = await supabase
      .from('aadi_package_inquiries')
      .update(patch)
      .eq('id', inquiryId)
      .select('*')
      .maybeSingle();

    if (error) {
      if (/column .* does not exist/i.test(error.message)) {
        return {
          ok: false,
          status: 400,
          error: 'Inquiry status columns are not yet in Postgres. Run the Phase C SQL migration in Supabase SQL Editor.',
        };
      }
      return { ok: false, status: 500, error: error.message };
    }
    if (!updated) {
      return { ok: false, status: 404, error: 'Package inquiry not found.' };
    }
    return {
      ok: true,
      inquiry: {
        id: updated.id,
        packageName: updated.package_name,
        durationText: updated.duration_text,
        pickupCity: updated.pickup_city,
        travelDate: updated.travel_date,
        travellersSummary: updated.travellers_summary,
        pricePerPerson: updated.price_per_person,
        totalPartyPrice: updated.total_party_price,
        selectedSummary: updated.selected_summary,
        name: updated.name,
        phone: updated.phone,
        email: updated.email,
        specialRequests: updated.special_requests,
        status: VALID_INQUIRY_STATUSES.includes(updated.status) ? updated.status : 'new',
        adminNotes: updated.admin_notes || '',
        updatedAt: updated.updated_at || updated.created_at,
        createdAt: updated.created_at,
      },
    };
  }

  const db = readJsonDb();
  const target = (db.packageInquiries || []).find(item => item.id === inquiryId);
  if (!target) return { ok: false, status: 404, error: 'Package inquiry not found.' };
  if (nextStatus !== undefined) target.status = nextStatus;
  if (adminNotes !== undefined) target.adminNotes = String(adminNotes || '').trim();
  target.updatedAt = nowIso;
  writeJsonDb(db);
  return { ok: true, inquiry: target };
}

export async function adminUpdateBooking(bookingId, adminUser, updates) {
  let booking = null;
  if (isSupabaseEnabled()) {
    const supabase = getSupabaseClient();
    const { data: row } = await supabase
      .from('aadi_cab_bookings')
      .select('*')
      .or(`id.eq.${bookingId},reference_id.eq.${bookingId}`)
      .maybeSingle();
    booking = mapBookingFromRow(row);
  } else {
    const db = readJsonDb();
    booking = db.bookings.find(b => b.id === bookingId || b.referenceId === bookingId);
  }

  if (!booking) return { ok: false, status: 404, error: 'Booking not found.' };

  if (
    (updates.status === 'Cancelled' || updates.status === 'Rejected') &&
    !String(updates.cancellationReason || '').trim()
  ) {
    return {
      ok: false,
      status: 400,
      error: `Please enter a reason when marking a booking ${updates.status}.`,
    };
  }

  const nowIso = new Date().toISOString();
  const prevStatus = booking.status;

  const supplierCost =
    updates.supplierCost !== undefined
      ? Number(updates.supplierCost)
      : booking.internalSupplierPricing?.supplierCost ?? 0;
  const operationalCost =
    updates.operationalCost !== undefined
      ? Number(updates.operationalCost)
      : booking.internalSupplierPricing?.operationalCost ?? 0;
  const newCustomerPrice =
    updates.customerFinalPrice !== undefined
      ? Number(updates.customerFinalPrice)
      : booking.quotedPricing?.totalFare ?? 0;

  const prevPrice = booking.quotedPricing?.totalFare;
  const priceChanged =
    updates.customerFinalPrice !== undefined &&
    !Number.isNaN(newCustomerPrice) &&
    newCustomerPrice > 0 &&
    newCustomerPrice !== prevPrice;

  const updatedSupplierPricing = {
    supplierCost,
    operationalCost,
    customerSellingPrice: newCustomerPrice,
    marginAmount: newCustomerPrice - supplierCost - operationalCost,
  };

  let nextDriverAssignment = booking.driverAssignment;
  if (updates.driverAssignment) {
    const d = updates.driverAssignment;
    if (d.driverName || d.driverPhone || d.vehicleRegNumber) {
      nextDriverAssignment = {
        driverName: String(d.driverName || '').trim(),
        driverPhone: String(d.driverPhone || '').trim(),
        vehicleRegNumber: String(d.vehicleRegNumber || '').trim().toUpperCase(),
        assignedVehicleModel: String(d.assignedVehicleModel || booking.vehicleCategoryName).trim(),
      };
    }
  }

  let nextStatus = updates.status || booking.status;
  let customerNote = updates.customerNote ? String(updates.customerNote).trim() : '';
  let nextRevisedQuotation = booking.revisedQuotation || null;
  let nextQuotedPricing = { ...(booking.quotedPricing || {}) };

  if (
    priceChanged &&
    !['Cancelled', 'Rejected', 'Completed'].includes(nextStatus) &&
    (prevPrice === null || newCustomerPrice !== prevPrice)
  ) {
    nextStatus = 'Awaiting Customer Approval';
    nextRevisedQuotation = {
      amount: newCustomerPrice,
      note: updates.quoteReason || 'Operations verified route, tolls, and supplier availability.',
      updatedAt: nowIso,
      approvedAt: null,
    };
    if (!customerNote) {
      customerNote = `Final verified all-inclusive fare updated to ₹${newCustomerPrice.toLocaleString(
        'en-IN'
      )}. Please review and approve to confirm.`;
    }
  } else if (newCustomerPrice > 0) {
    nextQuotedPricing.totalFare = newCustomerPrice;
    nextQuotedPricing.requiresOpsQuote = false;
  }

  if (nextStatus === 'Driver Assigned') {
    if (
      !nextDriverAssignment?.driverName ||
      !nextDriverAssignment?.driverPhone ||
      !nextDriverAssignment?.vehicleRegNumber
    ) {
      return {
        ok: false,
        status: 400,
        error:
          'Driver Name, Phone, and Vehicle Registration Number are required before setting status to Driver Assigned.',
      };
    }
  }

  if (!BOOKING_STATUSES.includes(nextStatus)) {
    return { ok: false, status: 400, error: 'Invalid booking status.' };
  }

  const nextHistory = [...(booking.statusHistory || [])];
  if (nextStatus !== prevStatus || customerNote) {
    nextHistory.push({
      status: nextStatus,
      timestamp: nowIso,
      customerVisibleNote: customerNote || `Status updated to ${nextStatus}.`,
      actor: adminUser.email,
    });
  }

  const nextAgreedStops =
    updates.agreedStops && Array.isArray(updates.agreedStops)
      ? updates.agreedStops.filter(Boolean)
      : booking.agreedStops;

  const nextInternalNotes =
    updates.internalNotes !== undefined ? String(updates.internalNotes) : booking.internalNotes;
  const nextPaymentStatus =
    updates.paymentStatus !== undefined ? String(updates.paymentStatus) : booking.paymentStatus;
  const nextCancelReason =
    updates.cancellationReason !== undefined
      ? String(updates.cancellationReason)
      : booking.cancellationReason;

  let updatedBooking;
  if (isSupabaseEnabled()) {
    const supabase = getSupabaseClient();
    const { data: row, error } = await supabase
      .from('aadi_cab_bookings')
      .update({
        internal_supplier_pricing: updatedSupplierPricing,
        revised_quotation: nextRevisedQuotation,
        quoted_pricing: nextQuotedPricing,
        driver_assignment: nextDriverAssignment,
        status: nextStatus,
        updated_at: nowIso,
        status_history: nextHistory,
        agreed_stops: nextAgreedStops,
        internal_notes: nextInternalNotes,
        payment_status: nextPaymentStatus,
        cancellation_reason: nextCancelReason,
      })
      .eq('id', booking.id)
      .select('*')
      .single();

    if (error) return { ok: false, status: 500, error: error.message };
    updatedBooking = mapBookingFromRow(row);
  } else {
    const db = readJsonDb();
    const target = db.bookings.find(b => b.id === booking.id);
    Object.assign(target, {
      internalSupplierPricing: updatedSupplierPricing,
      revisedQuotation: nextRevisedQuotation,
      quotedPricing: nextQuotedPricing,
      driverAssignment: nextDriverAssignment,
      status: nextStatus,
      updatedAt: nowIso,
      statusHistory: nextHistory,
      agreedStops: nextAgreedStops,
      internalNotes: nextInternalNotes,
      paymentStatus: nextPaymentStatus,
      cancellationReason: nextCancelReason,
    });
    writeJsonDb(db);
    updatedBooking = target;
  }

  if (nextStatus !== prevStatus || customerNote || priceChanged) {
    const msg = customerNote || `Status updated to ${nextStatus}.`;
    const eventMap = {
      'Under Verification': 'verification_update',
      'Awaiting Customer Approval': priceChanged ? 'revised_quotation' : 'customer_approval_required',
      Confirmed: 'booking_confirmation',
      'Driver Assigned': 'driver_assignment',
      Cancelled: 'cancellation',
      Rejected: 'cancellation',
      Completed: 'booking_completion',
    };

    const emailRes = await sendCabStatusUpdateEmail({
      booking: updatedBooking,
      eventType: eventMap[nextStatus] || 'verification_update',
      customerMessage: msg,
    });

    await saveNotificationEntry({
      bookingId: booking.id,
      referenceId: booking.referenceId,
      recipientRole: 'customer',
      eventType: eventMap[nextStatus] || 'verification_update',
      message: `${booking.referenceId}: ${msg}`,
      emailDelivery: emailRes.customer,
    });
  }

  return { ok: true, booking: updatedBooking };
}

// ── TOUR PACKAGE INQUIRY PERSISTENCE + GMAIL ALERT ─────────────────────────────
export async function createPackageInquiry(body) {
  const name = String(body.name || '').trim();
  const phone = String(body.phone || '').trim();
  const cleanEmail = String(body.email || '').trim();
  if (!name || phone.replace(/\D/g, '').length < 8) {
    return { ok: false, status: 400, error: 'Name and valid phone number are required.' };
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, status: 400, error: 'Please enter a valid email address so we can send your quote & itinerary PDF.' };
  }

  const rawPerPerson = Number(body.pricePerPerson);
  const rawTotal = Number(body.totalPartyPrice);

  const inquiry = {
    id: `inq-${crypto.randomUUID().slice(0, 8)}`,
    packageName: String(body.packageName || 'Himalayan Package'),
    durationText: String(body.durationText || ''),
    pickupCity: String(body.pickupCity || ''),
    dropCity: String(body.dropCity || 'Same as Pickup'),
    travelDate: String(body.travelDate || ''),
    travellersSummary: String(body.travellersSummary || ''),
    pricePerPerson: Number.isFinite(rawPerPerson) && rawPerPerson >= 0 ? Math.round(rawPerPerson) : 0,
    totalPartyPrice: Number.isFinite(rawTotal) && rawTotal >= 0 ? Math.round(rawTotal) : 0,
    selectedSummary: String(body.selectedSummary || ''),
    name,
    phone,
    email: cleanEmail,
    specialRequests: String(body.specialRequests || '').trim(),
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseEnabled()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('aadi_package_inquiries').insert({
      id: inquiry.id,
      package_name: inquiry.packageName,
      duration_text: inquiry.durationText,
      pickup_city: inquiry.pickupCity,
      travel_date: inquiry.travelDate,
      travellers_summary: inquiry.travellersSummary,
      price_per_person: inquiry.pricePerPerson,
      total_party_price: inquiry.totalPartyPrice,
      selected_summary: inquiry.selectedSummary,
      name: inquiry.name,
      phone: inquiry.phone,
      email: inquiry.email,
      special_requests: inquiry.specialRequests,
      created_at: inquiry.createdAt,
    });
    if (error) return { ok: false, status: 500, error: error.message };
  } else {
    const db = readJsonDb();
    db.packageInquiries.unshift(inquiry);
    writeJsonDb(db);
  }

  const emailResult = await sendPackageInquiryEmails(inquiry);
  return { ok: true, inquiry, emailResult };
}
