/**
 * Server-Side Hotel Management Data Store & Auth Helpers
 * - Strictly uses SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY on the server.
 * - Never exposes hotel_rates, hotels_private, or review_note to public callers.
 * - Verifies admin privileges strictly against Supabase Auth JWT + public.profiles.role === 'admin'.
 */

import { createClient } from '@supabase/supabase-js';
import { computeServerHotelPrice } from './priceEngine.js';
import { sanitizeAndPrepareHotelImage } from './imageSecurity.js';
import { getAdminAlertEmail, isGmailConfigured, sendEmail } from '../notifications/emailService.js';
import { evaluateHotelReadiness, HOTEL_PLAIN_DICTIONARY } from './readinessConfig.js';

export function isSupabaseHotelsConfigured() {
  return Boolean(
    (process.env.SUPABASE_URL || '').trim() &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  );
}

export function getServiceSupabaseClient() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) return null;

  const cacheKey = `${url}:${key.slice(-8)}`;
  if (!globalThis._aadiHotelsSupabase || globalThis._aadiHotelsSupabaseKey !== cacheKey) {
    globalThis._aadiHotelsSupabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    globalThis._aadiHotelsSupabaseKey = cacheKey;
  }
  return globalThis._aadiHotelsSupabase;
}

export function extractAuthBearer(headers) {
  const raw = headers?.authorization || headers?.Authorization || '';
  if (typeof raw === 'string' && raw.startsWith('Bearer ')) {
    return raw.slice(7).trim();
  }
  return null;
}

/**
 * Verifies a Supabase Auth JWT on the server and checks `public.profiles.role === 'admin'`.
 */
export async function verifySupabaseAdmin(headers, { supabaseClient } = {}) {
  const token = extractAuthBearer(headers);
  if (!token) {
    return { ok: false, status: 401, error: 'Supabase admin authentication token required.' };
  }

  const supabase = supabaseClient || getServiceSupabaseClient();
  if (!supabase) {
    return { ok: false, status: 503, error: 'Supabase service credentials are not configured on the server.' };
  }

  const { data: userRes, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !userRes?.user) {
    return { ok: false, status: 401, error: 'Invalid or expired Supabase session token.' };
  }

  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('id, role, full_name, phone')
    .eq('id', userRes.user.id)
    .maybeSingle();

  if (profErr) {
    return { ok: false, status: 500, error: `Failed to verify admin profile: ${profErr.message}` };
  }

  if (!profile || profile.role !== 'admin') {
    const foundRole = profile?.role || 'no profile row';
    return { ok: false, status: 403, error: `Forbidden: admin role in profiles table required (found: ${foundRole}).` };
  }

  return { ok: true, user: userRes.user, profile };
}

/**
 * Verifies a Supabase Auth JWT for Hotel Owner / Partner portal access (`role` in `'hotel_owner' | 'admin'`).
 */
export async function verifySupabaseHotelOwner(headers, { supabaseClient } = {}) {
  const token = extractAuthBearer(headers);
  if (!token) {
    return { ok: false, status: 401, error: 'Hotel partner sign-in required.' };
  }

  const supabase = supabaseClient || getServiceSupabaseClient();
  if (!supabase) {
    return { ok: false, status: 503, error: 'Supabase service credentials are not configured on the server.' };
  }

  const { data: userRes, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !userRes?.user) {
    return { ok: false, status: 401, error: 'Invalid or expired partner session token.' };
  }

  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('id, role, full_name, phone')
    .eq('id', userRes.user.id)
    .maybeSingle();

  if (profErr) {
    return { ok: false, status: 500, error: `Failed to verify partner profile: ${profErr.message}` };
  }

  if (!profile || !['hotel_owner', 'admin'].includes(profile.role)) {
    const foundRole = profile?.role || 'customer';
    return {
      ok: false,
      status: 403,
      error: `Hotel Partner access required (current role: ${foundRole}). Ask AadiYatra Admin to onboard your partner account.`,
    };
  }

  return { ok: true, user: userRes.user, profile };
}

/**
 * Verifies any signed-in Supabase Auth user (`customer | hotel_owner | admin`) on the server.
 */
export async function verifySupabaseUser(headers, { supabaseClient } = {}) {
  const token = extractAuthBearer(headers);
  if (!token) {
    return { ok: false, status: 401, error: 'Sign in required.' };
  }

  const supabase = supabaseClient || getServiceSupabaseClient();
  if (!supabase) {
    return { ok: false, status: 503, error: 'Authentication service is not configured on the server.' };
  }

  const { data: userRes, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !userRes?.user) {
    return { ok: false, status: 401, error: 'Invalid or expired session token.' };
  }

  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('id, role, full_name, phone')
    .eq('id', userRes.user.id)
    .maybeSingle();

  if (profErr) {
    return { ok: false, status: 500, error: `Failed to verify user profile: ${profErr.message}` };
  }

  const role = ['customer', 'hotel_owner', 'admin'].includes(profile?.role)
    ? profile.role
    : 'customer';
  const name =
    profile?.full_name ||
    userRes.user.user_metadata?.full_name ||
    userRes.user.user_metadata?.name ||
    (userRes.user.email ? userRes.user.email.split('@')[0] : 'Traveller');
  const phone = profile?.phone || userRes.user.user_metadata?.phone || '';

  return {
    ok: true,
    user: {
      id: userRes.user.id,
      email: userRes.user.email || '',
      name,
      phone,
      phoneVerified: Boolean(userRes.user.email_confirmed_at || userRes.user.phone_confirmed_at),
      role,
    },
    profile: profile || { id: userRes.user.id, role, full_name: name, phone },
  };
}

/**
 * Generates an honest checklist of missing or unconfirmed fields for admin review.
 */
export function computeMissingChecklist(hotel, { rates = [], privateDetails = null, images = [] } = {}) {
  const items = [];

  if (!hotel.area) items.push('Area / locality missing');
  if (!hotel.address) items.push('Full property address missing');
  if (!hotel.location_note) items.push('Distance / location reference point missing');
  if (hotel.star_claim && !hotel.star_verified) {
    items.push(`Star claim "${hotel.star_claim}" is NOT verified (hidden publicly)`);
  }
  if (!hotel.verified_by_team) {
    items.push('Not yet physically visited/verified by AadiYatra team');
  }
  if (!Array.isArray(hotel.amenities) || hotel.amenities.length === 0) {
    items.push('Confirmed amenities list is empty (shows as "Not provided yet")');
  }
  if (
    Array.isArray(hotel.meal_plans) &&
    hotel.meal_plans.includes('breakfast_or_dinner')
  ) {
    items.push('Meal plan ambiguity: "Breakfast or Dinner" — confirm which single meal is included');
  }
  if (
    hotel.meal_timings &&
    String(hotel.meal_timings.applies_to || '').toUpperCase().includes('CONFIRM')
  ) {
    items.push('Meal timings copied generally — confirm exact timings with this hotel');
  }

  if (!rates || rates.length === 0) {
    items.push('No room rates configured');
  } else {
    if (rates.some(r => !r.basis_confirmed)) {
      items.push(HOTEL_PLAIN_DICTIONARY.basisUnconfirmed);
    }
    if (rates.some(r => r.includes_tax === null || r.includes_tax === undefined)) {
      items.push(HOTEL_PLAIN_DICTIONARY.taxUnknown);
    }
    if (rates.some(r => !r.valid_from || !r.valid_to)) {
      items.push(HOTEL_PLAIN_DICTIONARY.datesUnset);
    }
  }

  const approvedImages = (images || []).filter(img => img.status === 'approved');
  if ((images || []).length === 0) {
    items.push('No hotel photos uploaded');
  } else if (approvedImages.length === 0) {
    items.push('Uploaded photos are still pending admin approval');
  }

  if (!privateDetails?.owner_phone && !privateDetails?.owner_whatsapp && !privateDetails?.owner_email) {
    items.push(`${HOTEL_PLAIN_DICTIONARY.hotelsPrivateTitle}: contact phone or email missing`);
  }
  if (!privateDetails?.registration_no && !privateDetails?.gst_no) {
    items.push('Hotel registration / GST certificate number missing');
  }
  if (!Array.isArray(hotel.notes) || hotel.notes.length === 0) {
    items.push('Property policies / check-in-out / honest notes missing');
  }

  return items;
}

export async function signImages(supabase, images) {
  const list = Array.isArray(images) ? images : [];
  if (list.length === 0) return [];

  const signed = await Promise.all(
    list.map(async img => {
      if (!img.storage_path) return { ...img, signed_url: null };
      const { data, error } = await supabase.storage
        .from('hotel-photos')
        .createSignedUrl(img.storage_path, 3600);
      return {
        ...img,
        signed_url: error ? null : data?.signedUrl || null,
      };
    })
  );
  return signed;
}

export async function writeAuditLog(supabase, { actorId, action, entity, entityId = null, diff = null }) {
  try {
    await supabase.from('audit_log').insert({
      actor: actorId || null,
      action,
      entity,
      entity_id: entityId,
      diff,
    });
  } catch (err) {
    console.warn('[audit_log warning]:', err?.message || err);
  }
}

// ── PUBLIC READERS (ONLY hotels_public & hotel_images_public — NEVER rates or private) ──

export async function listPublicHotels({ destination } = {}) {
  if (!isSupabaseHotelsConfigured()) {
    return { ok: true, configured: false, tablesReady: false, hotels: [] };
  }

  const supabase = getServiceSupabaseClient();
  let query = supabase
    .from('hotels_public')
    .select(
      'id, slug, name, destination, area, address, location_note, star_rating, property_type, meal_plan_label, meal_plans, meal_timings, amenities, notes, verified_by_team, verified_on, source, updated_at'
    )
    .order('name', { ascending: true });

  if (destination && destination.trim()) {
    query = query.ilike('destination', destination.trim().toLowerCase());
  }

  const { data: hotelRows, error: hotelErr } = await query;
  if (hotelErr) {
    // Table/view might not exist yet if user hasn't run migration
    return {
      ok: true,
      configured: true,
      tablesReady: false,
      error: hotelErr.message,
      hotels: [],
    };
  }

  const hotels = hotelRows || [];
  if (hotels.length === 0) {
    return { ok: true, configured: true, tablesReady: true, hotels: [] };
  }

  const hotelIds = hotels.map(h => h.id);
  const { data: imageRows } = await supabase
    .from('hotel_images_public')
    .select('id, hotel_id, storage_path, category, caption, alt_text, source, taken_on, sort_order')
    .in('hotel_id', hotelIds)
    .order('sort_order', { ascending: true });

  const signedImages = await signImages(supabase, imageRows || []);
  const imagesByHotel = new Map();
  for (const img of signedImages) {
    const arr = imagesByHotel.get(img.hotel_id) || [];
    arr.push({
      id: img.id,
      category: img.category,
      caption: img.caption,
      altText: img.alt_text,
      source: img.source,
      takenOn: img.taken_on,
      sortOrder: img.sort_order,
      url: img.signed_url,
    });
    imagesByHotel.set(img.hotel_id, arr);
  }

  return {
    ok: true,
    configured: true,
    tablesReady: true,
    hotels: hotels.map(h => ({
      ...h,
      images: imagesByHotel.get(h.id) || [],
    })),
  };
}

export async function getPublicHotelBySlug(slug) {
  const cleanSlug = String(slug || '').trim().toLowerCase();
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
    return { ok: false, status: 400, error: 'Invalid hotel slug.' };
  }

  if (!isSupabaseHotelsConfigured()) {
    return { ok: false, status: 404, error: 'Hotel not found.' };
  }

  const supabase = getServiceSupabaseClient();
  const { data: hotel, error } = await supabase
    .from('hotels_public')
    .select(
      'id, slug, name, destination, area, address, location_note, star_rating, property_type, meal_plan_label, meal_plans, meal_timings, amenities, notes, verified_by_team, verified_on, source, updated_at'
    )
    .eq('slug', cleanSlug)
    .maybeSingle();

  if (error) {
    return { ok: false, status: 500, error: error.message };
  }
  if (!hotel) {
    return { ok: false, status: 404, error: 'Approved hotel not found.' };
  }

  const { data: imageRows } = await supabase
    .from('hotel_images_public')
    .select('id, hotel_id, storage_path, category, caption, alt_text, source, taken_on, sort_order')
    .eq('hotel_id', hotel.id)
    .order('sort_order', { ascending: true });

  const signedImages = await signImages(supabase, imageRows || []);
  return {
    ok: true,
    hotel: {
      ...hotel,
      images: signedImages.map(img => ({
        id: img.id,
        category: img.category,
        caption: img.caption,
        altText: img.alt_text,
        source: img.source,
        takenOn: img.taken_on,
        sortOrder: img.sort_order,
        url: img.signed_url,
      })),
    },
  };
}

export async function calculatePublicHotelPrice(input) {
  if (!isSupabaseHotelsConfigured()) {
    return { ok: false, status: 503, error: 'Hotel pricing database is not configured.' };
  }

  const cleanSlug = typeof input?.hotelSlug === 'string' ? input.hotelSlug.trim().toLowerCase() : '';
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
    return { ok: false, status: 400, error: 'Valid hotelSlug is required.' };
  }

  const supabase = getServiceSupabaseClient();
  const { data: hotel, error: hErr } = await supabase
    .from('hotels')
    .select('id, slug, name, destination, status, meal_plans')
    .eq('slug', cleanSlug)
    .maybeSingle();

  if (hErr) {
    return { ok: false, status: 500, error: hErr.message };
  }
  if (!hotel || hotel.status !== 'approved') {
    return { ok: false, status: 404, error: 'Approved hotel not found.' };
  }

  const { data: rates, error: rErr } = await supabase
    .from('hotel_rates')
    .select('id, rooms, persons, rate_per_person, basis, basis_confirmed, includes_tax, season, valid_from, valid_to')
    .eq('hotel_id', hotel.id);

  if (rErr) {
    return { ok: false, status: 500, error: rErr.message };
  }

  const computed = computeServerHotelPrice({ hotel, rates: rates || [], input });
  if (!computed.valid) {
    return { ok: false, status: computed.status, error: computed.error };
  }

  // Strictly return customer-facing payload (never raw rates or _serverSnapshot)
  return { ok: true, status: 200, pricing: computed.payload };
}

// ── ADMIN OPERATIONS (Strictly protected by Supabase Admin Auth) ─────────────

export async function adminListHotels({ destination, status, search } = {}) {
  const supabase = getServiceSupabaseClient();
  if (!supabase) {
    return { ok: false, status: 503, error: 'Supabase service credentials are not configured.' };
  }

  let hQuery = supabase.from('hotels').select('*').order('created_at', { ascending: false });
  if (destination && destination !== 'ALL') {
    hQuery = hQuery.eq('destination', destination.toLowerCase());
  }
  if (status && status !== 'ALL') {
    hQuery = hQuery.eq('status', status);
  }

  const [
    { data: hotels, error: hErr },
    { data: allRates },
    { data: allPrivate },
    { data: allImages },
    { data: rateChanges },
    { data: auditRows },
  ] = await Promise.all([
    hQuery,
    supabase.from('hotel_rates').select('*').order('persons', { ascending: true }),
    supabase.from('hotels_private').select('*'),
    supabase.from('hotel_images').select('*').order('sort_order', { ascending: true }),
    supabase.from('hotel_rate_changes').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(200),
  ]);

  if (hErr) {
    return { ok: false, status: 500, error: hErr.message };
  }

  const signedImages = await signImages(supabase, allImages || []);

  const ratesMap = new Map();
  for (const r of allRates || []) {
    const arr = ratesMap.get(r.hotel_id) || [];
    arr.push(r);
    ratesMap.set(r.hotel_id, arr);
  }

  const privateMap = new Map();
  for (const p of allPrivate || []) {
    privateMap.set(p.hotel_id, p);
  }

  const imagesMap = new Map();
  for (const img of signedImages) {
    const arr = imagesMap.get(img.hotel_id) || [];
    arr.push(img);
    imagesMap.set(img.hotel_id, arr);
  }

  const auditMap = new Map();
  for (const log of auditRows || []) {
    const targetHotelId =
      log.entity === 'hotels' ? log.entity_id : log.diff?.hotelId || null;
    if (targetHotelId) {
      const arr = auditMap.get(targetHotelId) || [];
      arr.push(log);
      auditMap.set(targetHotelId, arr);
    }
  }

  let enriched = (hotels || []).map(h => {
    const rates = ratesMap.get(h.id) || [];
    const privateDetails = privateMap.get(h.id) || null;
    const images = imagesMap.get(h.id) || [];
    const readiness = evaluateHotelReadiness(h, { rates, privateDetails, images });
    return {
      ...h,
      rates,
      privateDetails,
      images,
      missingChecklist: computeMissingChecklist(h, { rates, privateDetails, images }),
      readiness,
      auditLogs: auditMap.get(h.id) || [],
    };
  });

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    enriched = enriched.filter(
      h =>
        h.name.toLowerCase().includes(q) ||
        h.slug.toLowerCase().includes(q) ||
        (h.area || '').toLowerCase().includes(q) ||
        h.destination.toLowerCase().includes(q)
    );
  }

  // Compute counts across all hotels regardless of filter
  const { data: statusRows } = await supabase.from('hotels').select('status, destination');
  const statusCounts = { draft: 0, pending_review: 0, approved: 0, rejected: 0, suspended: 0 };
  const destinations = new Set();
  for (const row of statusRows || []) {
    if (statusCounts[row.status] !== undefined) statusCounts[row.status] += 1;
    if (row.destination) destinations.add(row.destination);
  }

  return {
    ok: true,
    hotels: enriched,
    statusCounts,
    destinations: [...destinations].sort(),
    rateChanges: rateChanges || [],
  };
}

export function normalizeSlug(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function sanitizeHotelPayload(body) {
  const name = String(body.name || '').trim();
  const destination = String(body.destination || '').trim().toLowerCase();
  const slug = normalizeSlug(body.slug || name);
  const propertyType = ['hotel', 'homestay', 'resort', 'camp'].includes(body.property_type)
    ? body.property_type
    : 'hotel';

  return {
    slug,
    name,
    destination,
    area: body.area ? String(body.area).trim() : null,
    address: body.address ? String(body.address).trim() : null,
    location_note: body.location_note ? String(body.location_note).trim() : null,
    star_claim: body.star_claim ? String(body.star_claim).trim() : null,
    star_verified: Boolean(body.star_verified),
    property_type: propertyType,
    meal_plan_label: body.meal_plan_label ? String(body.meal_plan_label).trim() : null,
    meal_plans: Array.isArray(body.meal_plans) ? body.meal_plans.map(String).filter(Boolean) : [],
    meal_timings: body.meal_timings && typeof body.meal_timings === 'object' ? body.meal_timings : null,
    amenities: Array.isArray(body.amenities) ? body.amenities.map(String).filter(Boolean) : [],
    notes: Array.isArray(body.notes) ? body.notes.map(s => String(s).trim()).filter(Boolean) : [],
    verified_by_team: Boolean(body.verified_by_team),
    verified_on: body.verified_by_team && body.verified_on ? String(body.verified_on) : null,
    source: body.source === 'owner' ? 'owner' : 'admin',
  };
}

export async function adminCreateHotel(adminUser, body) {
  const supabase = getServiceSupabaseClient();
  const fields = sanitizeHotelPayload(body);

  if (!fields.name || !fields.destination || !fields.slug) {
    return { ok: false, status: 400, error: 'Hotel name, destination, and slug are required.' };
  }

  const initialStatus = ['draft', 'pending_review'].includes(body.status) ? body.status : 'draft';
  const { data: created, error } = await supabase
    .from('hotels')
    .insert({ ...fields, status: initialStatus })
    .select('*')
    .single();

  if (error) {
    return { ok: false, status: error.code === '23505' ? 409 : 400, error: error.message };
  }

  if (body.privateDetails) {
    await supabase.from('hotels_private').upsert({
      hotel_id: created.id,
      owner_name: body.privateDetails.owner_name || null,
      owner_phone: body.privateDetails.owner_phone || null,
      owner_whatsapp: body.privateDetails.owner_whatsapp || null,
      owner_email: body.privateDetails.owner_email || null,
      gst_no: body.privateDetails.gst_no || null,
      registration_no: body.privateDetails.registration_no || null,
      notes_internal: body.privateDetails.notes_internal || null,
    });
  }

  if (Array.isArray(body.rates)) {
    for (const r of body.rates) {
      const persons = Number(r.persons);
      const rate = Number(r.rate_per_person);
      const rooms = Number(r.rooms) || 1;
      if (Number.isInteger(persons) && persons > 0 && Number.isFinite(rate) && rate > 0) {
        await supabase.from('hotel_rates').upsert(
          {
            hotel_id: created.id,
            occupancy_label: String(r.occupancy_label || `${rooms} Room - ${persons} Persons`),
            rooms,
            persons,
            rate_per_person: rate,
            basis: String(r.basis || 'per_person_per_night'),
            basis_confirmed: Boolean(r.basis_confirmed),
            includes_tax: r.includes_tax === null || r.includes_tax === undefined ? null : Boolean(r.includes_tax),
            season: String(r.season || 'standard'),
            valid_from: r.valid_from || null,
            valid_to: r.valid_to || null,
          },
          { onConflict: 'hotel_id,rooms,persons,season' }
        );
      }
    }
  }

  await writeAuditLog(supabase, {
    actorId: adminUser.id,
    action: 'hotel_created',
    entity: 'hotels',
    entityId: created.id,
    diff: { slug: created.slug, status: initialStatus },
  });

  return { ok: true, hotel: created };
}

export async function adminUpdateHotel(adminUser, hotelId, body) {
  const supabase = getServiceSupabaseClient();
  const { data: existing, error: fetchErr } = await supabase
    .from('hotels')
    .select('*')
    .eq('id', hotelId)
    .maybeSingle();

  if (fetchErr || !existing) {
    return { ok: false, status: 404, error: 'Hotel not found.' };
  }

  const fields = sanitizeHotelPayload({ ...existing, ...body });
  if (!fields.name || !fields.destination || !fields.slug) {
    return { ok: false, status: 400, error: 'Hotel name, destination, and slug cannot be empty.' };
  }

  const { data: updated, error: updErr } = await supabase
    .from('hotels')
    .update(fields)
    .eq('id', hotelId)
    .select('*')
    .single();

  if (updErr) {
    return { ok: false, status: 400, error: updErr.message };
  }

  if (body.privateDetails) {
    await supabase.from('hotels_private').upsert({
      hotel_id: hotelId,
      owner_name: body.privateDetails.owner_name || null,
      owner_phone: body.privateDetails.owner_phone || null,
      owner_whatsapp: body.privateDetails.owner_whatsapp || null,
      owner_email: body.privateDetails.owner_email || null,
      gst_no: body.privateDetails.gst_no || null,
      registration_no: body.privateDetails.registration_no || null,
      notes_internal: body.privateDetails.notes_internal || null,
    });
  }

  if (Array.isArray(body.rates)) {
    // Sync rates: delete removed rows by id if present, upsert kept/new rows
    const incomingIds = new Set(body.rates.map(r => r.id).filter(Boolean));
    const { data: existingRates } = await supabase.from('hotel_rates').select('id').eq('hotel_id', hotelId);
    for (const er of existingRates || []) {
      if (!incomingIds.has(er.id)) {
        await supabase.from('hotel_rates').delete().eq('id', er.id);
      }
    }

    for (const r of body.rates) {
      const persons = Number(r.persons);
      const rate = Number(r.rate_per_person);
      const rooms = Number(r.rooms) || 1;
      if (!Number.isInteger(persons) || persons <= 0 || !Number.isFinite(rate) || rate <= 0) {
        return { ok: false, status: 400, error: 'Each rate row requires integer persons > 0 and rate > 0.' };
      }
      const rowPayload = {
        hotel_id: hotelId,
        occupancy_label: String(r.occupancy_label || `${rooms} Room - ${persons} Persons`),
        rooms,
        persons,
        rate_per_person: rate,
        basis: String(r.basis || 'per_person_per_night'),
        basis_confirmed: Boolean(r.basis_confirmed),
        includes_tax: r.includes_tax === null || r.includes_tax === undefined ? null : Boolean(r.includes_tax),
        season: String(r.season || 'standard'),
        valid_from: r.valid_from || null,
        valid_to: r.valid_to || null,
      };
      if (r.id) {
        await supabase.from('hotel_rates').update(rowPayload).eq('id', r.id);
      } else {
        await supabase.from('hotel_rates').upsert(rowPayload, { onConflict: 'hotel_id,rooms,persons,season' });
      }
    }
  }

  await writeAuditLog(supabase, {
    actorId: adminUser.id,
    action: 'hotel_updated',
    entity: 'hotels',
    entityId: hotelId,
    diff: { name: updated.name, destination: updated.destination },
  });

  return { ok: true, hotel: updated };
}

export async function adminReviewHotel(
  adminUser,
  hotelId,
  { action, reason, overrideReason },
  { supabaseClient = null } = {}
) {
  const supabase = supabaseClient || getServiceSupabaseClient();
  const { data: hotel } = await supabase.from('hotels').select('*').eq('id', hotelId).maybeSingle();
  if (!hotel) return { ok: false, status: 404, error: 'Hotel not found.' };

  if (action === 'approve') {
    const [{ data: rates }, { data: privateDetails }, { data: images }] = await Promise.all([
      supabase.from('hotel_rates').select('*').eq('hotel_id', hotelId),
      supabase.from('hotels_private').select('*').eq('hotel_id', hotelId).maybeSingle(),
      supabase.from('hotel_images').select('*').eq('hotel_id', hotelId),
    ]);

    const readiness = evaluateHotelReadiness(hotel, {
      rates: rates || [],
      privateDetails: privateDetails || null,
      images: images || [],
    });

    const cleanOverride = String(overrideReason || '').trim();

    // Enforce the readiness gate for hotels approved from now on (unless admin supplies a typed override reason)
    if (!readiness.canGoLive && !cleanOverride) {
      return {
        ok: false,
        status: 400,
        error: `Cannot publish live until required items are complete (${readiness.missingGoLiveLabels.join('; ')}). Complete them or enter a typed reason to Approve anyway.`,
      };
    }

    const { error } = await supabase
      .from('hotels')
      .update({
        status: 'approved',
        approved_by: adminUser.id,
        approved_at: new Date().toISOString(),
        review_note: null,
      })
      .eq('id', hotelId);
    if (error) return { ok: false, status: 400, error: error.message };

    await writeAuditLog(supabase, {
      actorId: adminUser.id,
      action: cleanOverride && !readiness.canGoLive ? 'hotel_approved_override' : 'hotel_approved',
      entity: 'hotels',
      entityId: hotelId,
      diff: {
        from: hotel.status,
        to: 'approved',
        ...(cleanOverride && !readiness.canGoLive
          ? { overrideReason: cleanOverride, missingRequired: readiness.missingGoLiveLabels }
          : {}),
      },
    });
    return {
      ok: true,
      status: 'approved',
      overrideUsed: Boolean(cleanOverride && !readiness.canGoLive),
    };
  }

  if (action === 'reject') {
    const cleanReason = String(reason || '').trim();
    if (!cleanReason) {
      return { ok: false, status: 400, error: 'A rejection reason is required.' };
    }
    const { error } = await supabase
      .from('hotels')
      .update({
        status: 'rejected',
        review_note: cleanReason,
      })
      .eq('id', hotelId);
    if (error) return { ok: false, status: 400, error: error.message };

    await writeAuditLog(supabase, {
      actorId: adminUser.id,
      action: 'hotel_rejected',
      entity: 'hotels',
      entityId: hotelId,
      diff: { from: hotel.status, to: 'rejected', reason: cleanReason },
    });
    return { ok: true, status: 'rejected' };
  }

  if (action === 'suspend') {
    const cleanReason = String(reason || 'Suspended by operations admin').trim();
    const { error } = await supabase
      .from('hotels')
      .update({
        status: 'suspended',
        review_note: cleanReason,
      })
      .eq('id', hotelId);
    if (error) return { ok: false, status: 400, error: error.message };

    await writeAuditLog(supabase, {
      actorId: adminUser.id,
      action: 'hotel_suspended',
      entity: 'hotels',
      entityId: hotelId,
      diff: { from: hotel.status, to: 'suspended', reason: cleanReason },
    });
    return { ok: true, status: 'suspended' };
  }

  return { ok: false, status: 400, error: 'Unsupported review action.' };
}

export async function adminResolvePendingChanges(adminUser, hotelId, { decision, reviewNote }) {
  const supabase = getServiceSupabaseClient();
  const { data: hotel } = await supabase.from('hotels').select('*').eq('id', hotelId).maybeSingle();
  if (!hotel || !hotel.pending_changes) {
    return { ok: false, status: 404, error: 'No pending changes found for this hotel.' };
  }

  const allowedKeys = [
    'name',
    'area',
    'address',
    'location_note',
    'property_type',
    'meal_plan_label',
    'meal_plans',
    'meal_timings',
    'amenities',
    'notes',
  ];

  if (decision === 'apply') {
    const patch = { pending_changes: null };
    for (const key of allowedKeys) {
      if (hotel.pending_changes[key] !== undefined) {
        patch[key] = hotel.pending_changes[key];
      }
    }
    const { error } = await supabase.from('hotels').update(patch).eq('id', hotelId);
    if (error) return { ok: false, status: 400, error: error.message };

    await writeAuditLog(supabase, {
      actorId: adminUser.id,
      action: 'pending_changes_applied',
      entity: 'hotels',
      entityId: hotelId,
      diff: hotel.pending_changes,
    });
    return { ok: true };
  }

  if (decision === 'reject') {
    const { error } = await supabase
      .from('hotels')
      .update({
        pending_changes: null,
        review_note: reviewNote ? String(reviewNote).trim() : hotel.review_note,
      })
      .eq('id', hotelId);
    if (error) return { ok: false, status: 400, error: error.message };

    await writeAuditLog(supabase, {
      actorId: adminUser.id,
      action: 'pending_changes_rejected',
      entity: 'hotels',
      entityId: hotelId,
      diff: { rejectedChanges: hotel.pending_changes, note: reviewNote || null },
    });
    return { ok: true };
  }

  return { ok: false, status: 400, error: 'Decision must be "apply" or "reject".' };
}

export async function adminResolveRateChange(adminUser, changeId, { decision }) {
  const supabase = getServiceSupabaseClient();
  const { data: change } = await supabase
    .from('hotel_rate_changes')
    .select('*')
    .eq('id', changeId)
    .maybeSingle();

  if (!change || change.status !== 'pending') {
    return { ok: false, status: 404, error: 'Pending rate change request not found.' };
  }

  if (decision === 'approve') {
    if (!change.rate_id) {
      return { ok: false, status: 400, error: 'Rate change row has no linked rate_id.' };
    }
    const { error: rateErr } = await supabase
      .from('hotel_rates')
      .update({ rate_per_person: change.new_rate, updated_at: new Date().toISOString() })
      .eq('id', change.rate_id);
    if (rateErr) return { ok: false, status: 400, error: rateErr.message };

    await supabase
      .from('hotel_rate_changes')
      .update({
        status: 'approved',
        reviewed_by: adminUser.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', changeId);

    await writeAuditLog(supabase, {
      actorId: adminUser.id,
      action: 'rate_change_approved',
      entity: 'hotel_rates',
      entityId: change.rate_id,
      diff: { old: change.old_rate, new: change.new_rate },
    });
    return { ok: true };
  }

  if (decision === 'reject') {
    await supabase
      .from('hotel_rate_changes')
      .update({
        status: 'rejected',
        reviewed_by: adminUser.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', changeId);

    await writeAuditLog(supabase, {
      actorId: adminUser.id,
      action: 'rate_change_rejected',
      entity: 'hotel_rate_changes',
      entityId: changeId,
      diff: { old: change.old_rate, new: change.new_rate },
    });
    return { ok: true };
  }

  return { ok: false, status: 400, error: 'Decision must be "approve" or "reject".' };
}

export async function uploadAndInsertHotelImage({ supabase, hotelId, actorId, body, forcePending = false }) {
  const base64Raw = String(body?.base64Data || '').replace(/^data:[^;]+;base64,/, '');
  if (!base64Raw) {
    return { ok: false, status: 400, error: 'Image file data is empty.' };
  }
  const buffer = Buffer.from(base64Raw, 'base64');

  const prepared = sanitizeAndPrepareHotelImage({ buffer, hotelId });
  if (!prepared.ok) {
    return { ok: false, status: prepared.status, error: prepared.error };
  }

  let { error: uploadErr } = await supabase.storage
    .from('hotel-photos')
    .upload(prepared.storagePath, prepared.buffer, {
      contentType: prepared.contentType,
      upsert: false,
    });

  // Self-heal if Supabase bucket wasn't created yet
  if (uploadErr && /bucket/i.test(uploadErr.message || '')) {
    await supabase.storage.createBucket('hotel-photos', { public: false }).catch(() => {});
    const retry = await supabase.storage
      .from('hotel-photos')
      .upload(prepared.storagePath, prepared.buffer, {
        contentType: prepared.contentType,
        upsert: false,
      });
    uploadErr = retry.error;
  }

  if (uploadErr) {
    return { ok: false, status: 500, error: `Storage upload failed: ${uploadErr.message}` };
  }

  const validCategories = ['exterior', 'room', 'bathroom', 'view', 'common', 'food', 'road'];
  const category = validCategories.includes(body.category) ? body.category : 'room';
  const source = ['aadiyatra-team', 'hotel-provided', 'demo'].includes(body.source)
    ? body.source
    : 'hotel-provided';

  const { data: existingImgs } = await supabase
    .from('hotel_images')
    .select('sort_order')
    .eq('hotel_id', hotelId)
    .order('sort_order', { ascending: false })
    .limit(1);

  const nextOrder = (existingImgs?.[0]?.sort_order ?? -1) + 1;

  const { data: inserted, error: insErr } = await supabase
    .from('hotel_images')
    .insert({
      hotel_id: hotelId,
      storage_path: prepared.storagePath,
      category,
      caption: body.caption ? String(body.caption).trim() : null,
      alt_text: body.alt_text ? String(body.alt_text).trim() : null,
      source,
      taken_on: body.taken_on || null,
      sort_order: nextOrder,
      status: !forcePending && body.autoApprove === true ? 'approved' : 'pending',
    })
    .select('*')
    .single();

  if (insErr) {
    return { ok: false, status: 500, error: insErr.message };
  }

  await writeAuditLog(supabase, {
    actorId: actorId || null,
    action: 'hotel_image_uploaded',
    entity: 'hotel_images',
    entityId: inserted.id,
    diff: { hotelId, category, source, status: inserted.status },
  });

  const [signed] = await signImages(supabase, [inserted]);
  return { ok: true, image: signed };
}

export async function adminUploadHotelImage(adminUser, hotelId, body) {
  const supabase = getServiceSupabaseClient();
  const { data: hotel } = await supabase.from('hotels').select('id').eq('id', hotelId).maybeSingle();
  if (!hotel) return { ok: false, status: 404, error: 'Hotel not found.' };

  return uploadAndInsertHotelImage({
    supabase,
    hotelId,
    actorId: adminUser.id,
    body: { ...body, source: body.source || 'aadiyatra-team' },
    forcePending: false,
  });
}

/**
 * Authenticated Hotel Owner Submission ("Submit your hotel to add in packages").
 * Always writes `status = 'pending_review'`, links `hotel_members`, keeps verification flags false, and attaches pending photos.
 */
export async function submitOwnerHotel(ownerUser, body) {
  const supabase = getServiceSupabaseClient();
  if (!supabase) {
    return { ok: false, status: 503, error: 'Hotel database is not configured on the server.' };
  }

  const name = String(body?.name || '').trim();
  const destination = String(body?.destination || '').trim().toLowerCase();
  const ownerName = String(body?.privateDetails?.owner_name || body?.ownerName || '').trim();
  const ownerPhone = String(body?.privateDetails?.owner_phone || body?.ownerPhone || '').trim();
  const ownerWhatsapp = String(body?.privateDetails?.owner_whatsapp || ownerPhone).trim();
  const ownerEmail = String(body?.privateDetails?.owner_email || body?.ownerEmail || ownerUser.email || '').trim();

  if (!name || name.length < 3) {
    return { ok: false, status: 400, error: 'Please enter the hotel / property name (min 3 characters).' };
  }
  if (!destination) {
    return { ok: false, status: 400, error: 'Please choose a destination (e.g. Manali, Shimla, Dharamshala).' };
  }
  if (!ownerName || ownerPhone.replace(/\D/g, '').length < 8) {
    return { ok: false, status: 400, error: 'Contact person name and a valid 10-digit phone number are required.' };
  }

  const baseSlug = normalizeSlug(name);
  let uniqueSlug = baseSlug || `hotel-${Date.now().toString(36)}`;
  const { data: slugTaken } = await supabase
    .from('hotels')
    .select('id')
    .eq('slug', uniqueSlug)
    .maybeSingle();
  if (slugTaken) {
    uniqueSlug = `${uniqueSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const sanitized = sanitizeHotelPayload({
    ...body,
    slug: uniqueSlug,
    star_verified: false,
    verified_by_team: false,
    verified_on: null,
    source: 'owner',
  });

  const { data: created, error: createErr } = await supabase
    .from('hotels')
    .insert({
      ...sanitized,
      slug: uniqueSlug,
      star_verified: false,
      verified_by_team: false,
      verified_on: null,
      source: 'owner',
      status: 'pending_review',
    })
    .select('*')
    .single();

  if (createErr) {
    return { ok: false, status: 400, error: createErr.message };
  }

  // Link this hotel strictly to the signed-in owner account
  await supabase.from('hotel_members').upsert({
    hotel_id: created.id,
    user_id: ownerUser.id,
  });

  await supabase.from('hotels_private').upsert({
    hotel_id: created.id,
    owner_name: ownerName,
    owner_phone: ownerPhone,
    owner_whatsapp: ownerWhatsapp || ownerPhone,
    owner_email: ownerEmail || null,
    gst_no: body?.privateDetails?.gst_no ? String(body.privateDetails.gst_no).trim() : null,
    registration_no: body?.privateDetails?.registration_no
      ? String(body.privateDetails.registration_no).trim()
      : null,
    notes_internal: body?.privateDetails?.notes_internal
      ? String(body.privateDetails.notes_internal).trim()
      : `Submitted by partner (${ownerUser.email || ownerUser.id}).`,
  });

  if (Array.isArray(body?.rates)) {
    for (const r of body.rates.slice(0, 12)) {
      const persons = Number(r.persons);
      const rate = Number(r.rate_per_person);
      const rooms = Number(r.rooms) || 1;
      if (Number.isInteger(persons) && persons > 0 && Number.isFinite(rate) && rate > 0) {
        await supabase.from('hotel_rates').upsert(
          {
            hotel_id: created.id,
            occupancy_label: String(r.occupancy_label || `${rooms} Room - ${persons} Persons`),
            rooms,
            persons,
            rate_per_person: rate,
            basis: String(r.basis || 'per_person_per_night'),
            basis_confirmed: false,
            includes_tax:
              r.includes_tax === null || r.includes_tax === undefined ? null : Boolean(r.includes_tax),
            season: ['standard', 'peak', 'off'].includes(r.season) ? r.season : 'standard',
          },
          { onConflict: 'hotel_id,rooms,persons,season' }
        );
      }
    }
  }

  let uploadedImagesCount = 0;
  const imageErrors = [];
  if (Array.isArray(body?.images)) {
    for (const img of body.images.slice(0, 6)) {
      const imgRes = await uploadAndInsertHotelImage({
        supabase,
        hotelId: created.id,
        actorId: ownerUser.id,
        body: { ...img, source: 'hotel-provided' },
        forcePending: true,
      });
      if (imgRes.ok) {
        uploadedImagesCount += 1;
      } else if (imgRes.error) {
        imageErrors.push(imgRes.error);
      }
    }
  }

  await writeAuditLog(supabase, {
    actorId: ownerUser.id,
    action: 'hotel_owner_submitted',
    entity: 'hotels',
    entityId: created.id,
    diff: {
      slug: created.slug,
      destination: created.destination,
      ownerEmail: ownerUser.email,
      uploadedImagesCount,
    },
  });

  if (isGmailConfigured()) {
    await sendEmail({
      to: getAdminAlertEmail(),
      subject: `Partner Hotel Pending Review: ${created.name} (${created.destination})`,
      html: `<p>An approved Hotel Partner (${ownerUser.email}) submitted a property for review in <strong>/admin</strong>:</p>
        <ul>
          <li><strong>Property:</strong> ${created.name}</li>
          <li><strong>Destination:</strong> ${created.destination}${created.area ? ` (${created.area})` : ''}</li>
          <li><strong>Contact:</strong> ${ownerName} (${ownerPhone})</li>
          <li><strong>Photos uploaded:</strong> ${uploadedImagesCount}</li>
        </ul>`,
    }).catch(() => {});
  }

  return {
    ok: true,
    hotel: {
      id: created.id,
      slug: created.slug,
      name: created.name,
      destination: created.destination,
      status: created.status,
      uploadedImagesCount,
      imageErrors,
    },
  };
}

export async function listOwnerSubmittedHotels(ownerUser) {
  const supabase = getServiceSupabaseClient();
  if (!supabase) return { ok: false, status: 503, error: 'Database not configured.' };

  const { data: links, error: linkErr } = await supabase
    .from('hotel_members')
    .select('hotel_id')
    .eq('user_id', ownerUser.id);

  if (linkErr) return { ok: false, status: 500, error: linkErr.message };
  const hotelIds = (links || []).map(l => l.hotel_id).filter(Boolean);
  if (hotelIds.length === 0) return { ok: true, hotels: [] };

  const { data: rows, error } = await supabase
    .from('hotels')
    .select('id, slug, name, destination, area, status, review_note, approved_at, created_at')
    .in('id', hotelIds)
    .order('created_at', { ascending: false });

  if (error) return { ok: false, status: 500, error: error.message };
  return { ok: true, hotels: rows || [] };
}

export async function adminListHotelOwners() {
  const supabase = getServiceSupabaseClient();
  if (!supabase) return { ok: false, status: 503, error: 'Database not configured.' };

  const { data: profs, error } = await supabase
    .from('profiles')
    .select('id, role, full_name, phone, created_at')
    .eq('role', 'hotel_owner')
    .order('created_at', { ascending: false });

  if (error) return { ok: false, status: 500, error: error.message };

  const { data: links } = await supabase.from('hotel_members').select('hotel_id, user_id');
  const { data: hotelsList } = await supabase.from('hotels').select('id, name, destination');
  const hotelMap = new Map((hotelsList || []).map(h => [h.id, h]));

  const { data: usersPage } = await supabase.auth.admin.listUsers({ perPage: 200 });
  const emailById = new Map((usersPage?.users || []).map(u => [u.id, u.email]));

  const owners = (profs || []).map(p => ({
    id: p.id,
    email: emailById.get(p.id) || '(email unknown)',
    full_name: p.full_name,
    phone: p.phone,
    created_at: p.created_at,
    hotels: (links || [])
      .filter(l => l.user_id === p.id)
      .map(l => hotelMap.get(l.hotel_id))
      .filter(Boolean),
  }));

  return { ok: true, owners };
}

export async function adminCreateOrInviteHotelOwner(adminUser, body) {
  const supabase = getServiceSupabaseClient();
  if (!supabase) return { ok: false, status: 503, error: 'Database not configured.' };

  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  const fullName = String(body?.fullName || '').trim();
  const hotelId = body?.hotelId ? String(body.hotelId).trim() : null;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, status: 400, error: 'Valid hotel partner email is required.' };
  }
  if (!password || password.length < 8) {
    return { ok: false, status: 400, error: 'Temporary partner password must be at least 8 characters.' };
  }

  let targetUserId = null;
  const { data: createdUser, error: createErr } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: fullName ? { full_name: fullName } : undefined,
  });

  if (createErr) {
    // Check if user already exists; if so update password & link role safely
    const { data: listRes } = await supabase.auth.admin.listUsers({ perPage: 200 });
    const existing = (listRes?.users || []).find(u => (u.email || '').toLowerCase() === email);
    if (!existing) {
      return { ok: false, status: 400, error: createErr.message };
    }
    targetUserId = existing.id;
    await supabase.auth.admin.updateUserById(targetUserId, { password, email_confirm: true });
  } else {
    targetUserId = createdUser.user.id;
  }

  // Never downgrade an existing admin
  const { data: curProf } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', targetUserId)
    .maybeSingle();

  const nextRole = curProf?.role === 'admin' ? 'admin' : 'hotel_owner';
  const { error: profErr } = await supabase.from('profiles').upsert({
    id: targetUserId,
    role: nextRole,
    full_name: fullName || null,
  });

  if (profErr) return { ok: false, status: 500, error: profErr.message };

  if (hotelId) {
    await supabase.from('hotel_members').upsert({
      hotel_id: hotelId,
      user_id: targetUserId,
    });
  }

  await writeAuditLog(supabase, {
    actorId: adminUser.id,
    action: 'hotel_owner_onboarded',
    entity: 'profiles',
    entityId: targetUserId,
    diff: { email, role: nextRole, hotelId },
  });

  return {
    ok: true,
    owner: { id: targetUserId, email, role: nextRole, full_name: fullName || null },
  };
}

export async function adminUpdateOrModerateImage(adminUser, hotelId, imageId, body) {
  const supabase = getServiceSupabaseClient();
  const patch = {};
  if (['pending', 'approved', 'rejected'].includes(body.status)) {
    patch.status = body.status;
  }
  if (body.caption !== undefined) patch.caption = body.caption ? String(body.caption).trim() : null;
  if (body.alt_text !== undefined) patch.alt_text = body.alt_text ? String(body.alt_text).trim() : null;
  if (body.sort_order !== undefined && Number.isInteger(Number(body.sort_order))) {
    patch.sort_order = Number(body.sort_order);
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, status: 400, error: 'No valid image updates supplied.' };
  }

  const { data: updated, error } = await supabase
    .from('hotel_images')
    .update(patch)
    .eq('id', imageId)
    .eq('hotel_id', hotelId)
    .select('*')
    .maybeSingle();

  if (error || !updated) {
    return { ok: false, status: 404, error: error?.message || 'Image not found.' };
  }

  await writeAuditLog(supabase, {
    actorId: adminUser.id,
    action: 'hotel_image_updated',
    entity: 'hotel_images',
    entityId: imageId,
    diff: patch,
  });

  const [signed] = await signImages(supabase, [updated]);
  return { ok: true, image: signed };
}

export async function adminReorderImages(adminUser, hotelId, orderedIds) {
  const supabase = getServiceSupabaseClient();
  if (!Array.isArray(orderedIds)) {
    return { ok: false, status: 400, error: 'orderedIds array is required.' };
  }
  for (let i = 0; i < orderedIds.length; i += 1) {
    await supabase
      .from('hotel_images')
      .update({ sort_order: i })
      .eq('id', orderedIds[i])
      .eq('hotel_id', hotelId);
  }
  await writeAuditLog(supabase, {
    actorId: adminUser.id,
    action: 'hotel_images_reordered',
    entity: 'hotels',
    entityId: hotelId,
    diff: { orderedIds },
  });
  return { ok: true };
}
