/**
 * Persistent JSON Store + Auth Session Manager + Booking Lifecycle Engine
 * Prototype file-backed persistence (writes to server/db/data.json locally,
 * or /tmp/aadiyatra-cabs-db.json if workspace is read-only).
 * Designed cleanly so swapping to PostgreSQL / Supabase requires editing only this file.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DEFAULT_MIN_ADVANCE_HOURS, calculateServerCabEstimate } from './cabConfig.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB_PATH = path.join(__dirname, '..', 'db', 'data.json');
const TMP_DB_PATH = '/tmp/aadiyatra-cabs-db.json';

const SESSION_SECRET = process.env.AUTH_SECRET || 'aadiyatra-dev-session-secret-change-in-prod';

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

function getDbPath() {
  const dir = path.dirname(LOCAL_DB_PATH);
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.accessSync(dir, fs.constants.W_OK);
    return LOCAL_DB_PATH;
  } catch {
    return TMP_DB_PATH;
  }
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

function buildInitialDb() {
  const adminEmail = process.env.ADMIN_EMAIL || 'ops@aadiyatra.in';
  const adminPassword = process.env.ADMIN_PASSWORD || 'AadiOps@2026';

  return {
    config: {
      minAdvanceHours: DEFAULT_MIN_ADVANCE_HOURS,
      updatedAt: new Date().toISOString(),
    },
    users: [
      {
        id: 'usr-admin-ops',
        name: 'AadiYatra Operations Desk',
        email: adminEmail.toLowerCase(),
        phone: '+91 8295865880',
        phoneVerified: true,
        role: 'admin',
        passwordHash: hashPassword(adminPassword),
        createdAt: new Date().toISOString(),
      },
    ],
    bookings: [],
    notifications: [],
  };
}

function readDb() {
  const dbPath = getDbPath();
  if (!fs.existsSync(dbPath)) {
    const initial = buildInitialDb();
    fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2));
    return initial;
  }
  try {
    const raw = fs.readFileSync(dbPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed.config) parsed.config = { minAdvanceHours: DEFAULT_MIN_ADVANCE_HOURS };
    if (!Array.isArray(parsed.users)) parsed.users = buildInitialDb().users;
    if (!Array.isArray(parsed.bookings)) parsed.bookings = [];
    if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
    return parsed;
  } catch {
    const initial = buildInitialDb();
    fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2));
    return initial;
  }
}

function writeDb(db) {
  const dbPath = getDbPath();
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
}

// ── STATELESS SIGNED SESSION TOKENS ────────────────────────────────────────────
export function createSessionToken(user) {
  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;

  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() > payload.exp) return null;

    // Look up latest user state if in DB (fallback to token payload on cold serverless)
    const db = readDb();
    const dbUser = db.users.find(u => u.id === payload.sub || u.email === payload.email);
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

export function registerUser({ name, email, phone, password }) {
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

  const db = readDb();
  if (db.users.some(u => u.email === cleanEmail)) {
    return { ok: false, status: 409, error: 'An account with this email already exists. Please log in.' };
  }

  const newUser = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    phoneVerified: true, // Prototype verification flag (SMS OTP requires Twilio/MSG91 in production)
    role: 'customer',
    passwordHash: hashPassword(cleanPass),
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  writeDb(db);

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

export function loginUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');

  if (!cleanEmail || !cleanPass) {
    return { ok: false, status: 400, error: 'Email and password are required.' };
  }

  const db = readDb();
  const user = db.users.find(u => u.email === cleanEmail);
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
export function getCabOpsConfig() {
  const db = readDb();
  return db.config;
}

export function updateCabOpsConfig({ minAdvanceHours }) {
  const hrs = Number(minAdvanceHours);
  if (Number.isNaN(hrs) || hrs < 12 || hrs > 336) {
    return { ok: false, status: 400, error: 'Minimum advance booking hours must be between 12 and 336 hours.' };
  }
  const db = readDb();
  db.config = {
    ...db.config,
    minAdvanceHours: hrs,
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  return { ok: true, config: db.config };
}

// ── NOTIFICATIONS LOGGER ───────────────────────────────────────────────────────
function recordNotification(db, { bookingId, referenceId, recipientRole, eventType, message }) {
  const entry = {
    id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
    bookingId,
    referenceId,
    recipientRole,
    eventType,
    message,
    channelStatus: 'logged_in_app_pending_external_webhook',
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(entry);
  return entry;
}

// ── BOOKING SANITIZATION (NEVER EXPOSE SUPPLIER RATES OR INTERNAL NOTES) ────────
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

// ── CREATE BOOKING REQUEST ─────────────────────────────────────────────────────
export function createCabBooking({ user, body }) {
  const db = readDb();
  const minAdvanceHours = db.config?.minAdvanceHours ?? DEFAULT_MIN_ADVANCE_HOURS;

  // Idempotency check to prevent duplicate submissions
  if (body.idempotencyKey) {
    const existing = db.bookings.find(
      b => b.customerId === user.id && b.idempotencyKey === body.idempotencyKey
    );
    if (existing) {
      return { ok: true, duplicate: true, booking: sanitizeBookingForCustomer(existing) };
    }
  }

  // Always recalculate & validate on server! Never trust client fare amounts.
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
    // Private server-side costing fields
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
    status: 'Request Received', // NEVER auto-confirmed!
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

  db.bookings.unshift(booking);

  recordNotification(db, {
    bookingId: booking.id,
    referenceId: booking.referenceId,
    recipientRole: 'admin',
    eventType: 'new_booking_request',
    message: `New private ${booking.vehicleCategoryName} request (${booking.pickup} -> ${booking.destination}) from ${contactName}.`,
  });

  recordNotification(db, {
    bookingId: booking.id,
    referenceId: booking.referenceId,
    recipientRole: 'customer',
    eventType: 'request_received',
    message: `Request ${booking.referenceId} received. Pending operations verification before confirmation.`,
  });

  writeDb(db);

  return { ok: true, booking: sanitizeBookingForCustomer(booking) };
}

export function getCustomerBookings(userId) {
  const db = readDb();
  return db.bookings
    .filter(b => b.customerId === userId)
    .map(sanitizeBookingForCustomer);
}

export function getBookingByIdForActor(bookingId, user) {
  const db = readDb();
  const booking = db.bookings.find(b => b.id === bookingId || b.referenceId === bookingId);
  if (!booking) {
    return { ok: false, status: 404, error: 'Booking request not found.' };
  }
  if (user.role !== 'admin' && booking.customerId !== user.id) {
    return { ok: false, status: 403, error: 'You do not have permission to view this booking.' };
  }

  const relatedNotifications = db.notifications
    .filter(
      n =>
        n.bookingId === booking.id &&
        (user.role === 'admin' || n.recipientRole === 'customer')
    )
    .slice(0, 15);

  return {
    ok: true,
    booking: user.role === 'admin' ? booking : sanitizeBookingForCustomer(booking),
    notifications: relatedNotifications,
  };
}

export function handleCustomerBookingAction(bookingId, user, { action, reason }) {
  const db = readDb();
  const idx = db.bookings.findIndex(b => b.id === bookingId || b.referenceId === bookingId);
  if (idx === -1) return { ok: false, status: 404, error: 'Booking not found.' };

  const booking = db.bookings[idx];
  if (booking.customerId !== user.id) {
    return { ok: false, status: 403, error: 'Unauthorized action on booking.' };
  }

  const nowIso = new Date().toISOString();

  if (action === 'approve_revised_quote') {
    if (booking.status !== 'Awaiting Customer Approval' || !booking.revisedQuotation) {
      return { ok: false, status: 400, error: 'No pending quotation requires approval.' };
    }
    booking.quotedPricing = {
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
    booking.revisedQuotation.approvedAt = nowIso;
    booking.status = 'Confirmed';
    booking.updatedAt = nowIso;
    booking.statusHistory.push({
      status: 'Confirmed',
      timestamp: nowIso,
      customerVisibleNote: `Customer approved updated quotation of ₹${booking.quotedPricing.totalFare.toLocaleString('en-IN')}. Booking confirmed.`,
      actor: user.email,
    });

    recordNotification(db, {
      bookingId: booking.id,
      referenceId: booking.referenceId,
      recipientRole: 'admin',
      eventType: 'booking_confirmation',
      message: `Customer approved revised fare ₹${booking.quotedPricing.totalFare} for ${booking.referenceId}.`,
    });

    writeDb(db);
    return { ok: true, booking: sanitizeBookingForCustomer(booking) };
  }

  if (action === 'cancel') {
    if (['Completed', 'Cancelled', 'Rejected'].includes(booking.status)) {
      return { ok: false, status: 400, error: `Booking is already ${booking.status}.` };
    }
    booking.status = 'Cancelled';
    booking.cancellationReason = String(reason || 'Cancelled by customer').trim();
    booking.updatedAt = nowIso;
    booking.statusHistory.push({
      status: 'Cancelled',
      timestamp: nowIso,
      customerVisibleNote: `Booking cancelled by customer. Reason: ${booking.cancellationReason}`,
      actor: user.email,
    });

    recordNotification(db, {
      bookingId: booking.id,
      referenceId: booking.referenceId,
      recipientRole: 'admin',
      eventType: 'cancellation',
      message: `Booking ${booking.referenceId} cancelled by customer (${booking.cancellationReason}).`,
    });

    writeDb(db);
    return { ok: true, booking: sanitizeBookingForCustomer(booking) };
  }

  return { ok: false, status: 400, error: 'Unsupported action.' };
}

// ── ADMIN OPERATIONS ───────────────────────────────────────────────────────────
export function getAdminBookings({ status, search }) {
  const db = readDb();
  let list = [...db.bookings];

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
  return {
    bookings: list,
    notifications: db.notifications.slice(0, 40),
  };
}

export function adminUpdateBooking(bookingId, adminUser, updates) {
  const db = readDb();
  const idx = db.bookings.findIndex(b => b.id === bookingId || b.referenceId === bookingId);
  if (idx === -1) return { ok: false, status: 404, error: 'Booking not found.' };

  const booking = db.bookings[idx];
  const nowIso = new Date().toISOString();
  const prevStatus = booking.status;

  // Validate Cancel / Reject reason
  if ((updates.status === 'Cancelled' || updates.status === 'Rejected') && !String(updates.cancellationReason || '').trim()) {
    return { ok: false, status: 400, error: `Please enter a reason when marking a booking ${updates.status}.` };
  }

  // Update internal supplier cost & selling quotation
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

  booking.internalSupplierPricing = {
    supplierCost,
    operationalCost,
    customerSellingPrice: newCustomerPrice,
    marginAmount: newCustomerPrice - supplierCost - operationalCost,
  };

  if (updates.agreedStops && Array.isArray(updates.agreedStops)) {
    booking.agreedStops = updates.agreedStops.filter(Boolean);
  }

  if (updates.internalNotes !== undefined) {
    booking.internalNotes = String(updates.internalNotes);
  }

  if (updates.paymentStatus !== undefined) {
    booking.paymentStatus = String(updates.paymentStatus);
  }

  if (updates.cancellationReason !== undefined) {
    booking.cancellationReason = String(updates.cancellationReason);
  }

  // Driver assignment validation
  if (updates.driverAssignment) {
    const d = updates.driverAssignment;
    if (d.driverName || d.driverPhone || d.vehicleRegNumber) {
      booking.driverAssignment = {
        driverName: String(d.driverName || '').trim(),
        driverPhone: String(d.driverPhone || '').trim(),
        vehicleRegNumber: String(d.vehicleRegNumber || '').trim().toUpperCase(),
        assignedVehicleModel: String(d.assignedVehicleModel || booking.vehicleCategoryName).trim(),
      };
    }
  }

  // Pricing rule: if final verified price differs from previous customer estimate (or was ops quote),
  // require explicit customer approval unless admin explicitly cancels/rejects.
  let nextStatus = updates.status || booking.status;
  let customerNote = updates.customerNote ? String(updates.customerNote).trim() : '';

  if (
    priceChanged &&
    !['Cancelled', 'Rejected', 'Completed'].includes(nextStatus) &&
    (prevPrice === null || newCustomerPrice !== prevPrice)
  ) {
    nextStatus = 'Awaiting Customer Approval';
    booking.revisedQuotation = {
      amount: newCustomerPrice,
      note: updates.quoteReason || 'Operations verified route, tolls, and supplier availability.',
      updatedAt: nowIso,
      approvedAt: null,
    };
    if (!customerNote) {
      customerNote = `Final verified all-inclusive fare updated to ₹${newCustomerPrice.toLocaleString('en-IN')}. Please review and approve to confirm.`;
    }
    recordNotification(db, {
      bookingId: booking.id,
      referenceId: booking.referenceId,
      recipientRole: 'customer',
      eventType: 'revised_quotation',
      message: `Updated fare ₹${newCustomerPrice.toLocaleString('en-IN')} ready for your approval on ${booking.referenceId}.`,
    });
  } else if (newCustomerPrice > 0 && booking.quotedPricing) {
    booking.quotedPricing.totalFare = newCustomerPrice;
    booking.quotedPricing.requiresOpsQuote = false;
  }

  if (nextStatus === 'Driver Assigned') {
    if (
      !booking.driverAssignment?.driverName ||
      !booking.driverAssignment?.driverPhone ||
      !booking.driverAssignment?.vehicleRegNumber
    ) {
      return {
        ok: false,
        status: 400,
        error: 'Driver Name, Phone, and Vehicle Registration Number are required before setting status to Driver Assigned.',
      };
    }
  }

  if (!BOOKING_STATUSES.includes(nextStatus)) {
    return { ok: false, status: 400, error: 'Invalid booking status.' };
  }

  booking.status = nextStatus;
  booking.updatedAt = nowIso;

  if (nextStatus !== prevStatus || customerNote) {
    booking.statusHistory.push({
      status: nextStatus,
      timestamp: nowIso,
      customerVisibleNote: customerNote || `Status updated to ${nextStatus}.`,
      actor: adminUser.email,
    });

    const eventMap = {
      'Under Verification': 'verification_update',
      'Awaiting Customer Approval': 'customer_approval_required',
      Confirmed: 'booking_confirmation',
      'Driver Assigned': 'driver_assignment',
      Cancelled: 'cancellation',
      Rejected: 'cancellation',
      Completed: 'booking_completion',
    };

    recordNotification(db, {
      bookingId: booking.id,
      referenceId: booking.referenceId,
      recipientRole: 'customer',
      eventType: eventMap[nextStatus] || 'verification_update',
      message: `${booking.referenceId}: ${customerNote || `Status updated to ${nextStatus}.`}`,
    });
  }

  writeDb(db);
  return { ok: true, booking };
}
