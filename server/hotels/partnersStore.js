/**
 * Phase B: Partner Applications, Invite Onboarding & Owner 5-Step Portal Store
 * - Public apply (`/api/partners/apply`): validates Indian mobile, silently drops honeypot,
 *   enforces IP rate limit & non-enumerating duplicate cooldown, stores in `partner_applications`,
 *   sends confirmation (with PARTNER_REPLY_WINDOW) and admin alert.
 * - Admin invite (`/api/admin/hotels/applications/:id/invite`): creates draft hotel shell +
 *   `hotel_members` + `profiles.role = 'hotel_owner'`, invites via Supabase Auth to `/partner`.
 * - Owner portal (`/api/hotels/owner/*`): strictly scoped via `hotel_members` to owner's own data.
 */

import { getAdminAlertEmail, isGmailConfigured, sendEmail } from '../notifications/emailService.js';
import {
  PARTNER_APPLY_DUPLICATE_WINDOW_MS,
  PARTNER_APPLY_MAX_PER_IP,
  PARTNER_APPLY_WINDOW_MS,
  PARTNER_REPLY_WINDOW,
} from './partnerConfig.js';
import {
  getServiceSupabaseClient,
  normalizeSlug,
  sanitizeHotelPayload,
  signImages,
  uploadAndInsertHotelImage,
  writeAuditLog,
} from './store.js';

// Sliding-window IP rate limit & recent duplicate spam tracking
const ipRequestLog = new Map(); // ip -> number[] timestamps
const recentEmailLog = new Map(); // lowerEmail -> timestamp
const recentIpSubmissionLog = new Map(); // ip -> { at, hotelKey }

export function resetPartnerApplyRateLimits() {
  ipRequestLog.clear();
  recentEmailLog.clear();
  recentIpSubmissionLog.clear();
}

export function extractClientIp(headers = {}, explicitIp = '') {
  if (explicitIp) return String(explicitIp).trim();
  const fwd = headers['x-forwarded-for'] || headers['X-Forwarded-For'] || '';
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  const realIp = headers['x-real-ip'] || headers['X-Real-Ip'] || '';
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return 'unknown-ip';
}

export function normalizeIndianMobile(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianMobile(rawPhone) {
  const tenDigits = normalizeIndianMobile(rawPhone);
  return /^[6-9]\d{9}$/.test(tenDigits);
}

const GENERIC_SUCCESS_MESSAGE = `Thank you. Your hotel partner request has been logged and our team will respond ${PARTNER_REPLY_WINDOW}.`;
const GENERIC_COOLDOWN_MESSAGE = `A partner request from these details or network was received recently. Our team reviews requests ${PARTNER_REPLY_WINDOW}; please call support if urgent.`;

/**
 * Public `POST /api/partners/apply` handler (NO login required).
 */
export async function applyAsPartner(
  { body, headers = {}, ip = '', siteOrigin = '' },
  { supabaseClient = null, sendEmailFn = null, nowFn = () => Date.now() } = {}
) {
  const now = nowFn();
  const payload = body && typeof body === 'object' ? body : {};

  // 1. Silent honeypot rejection (never persists, never increments spam/exists signals, never sends email)
  const hp = String(
    payload.website || payload.companyUrl || payload.company_url || payload._hp || ''
  ).trim();
  if (hp.length > 0) {
    return {
      ok: true,
      status: 200,
      payload: {
        ok: true,
        message: GENERIC_SUCCESS_MESSAGE,
        replyWindow: PARTNER_REPLY_WINDOW,
      },
    };
  }

  // 2. Per-IP sliding-window rate limit (before heavy validation / DB hits)
  const clientIp = extractClientIp(headers, ip);
  const cutoff = now - PARTNER_APPLY_WINDOW_MS;
  const existingHits = (ipRequestLog.get(clientIp) || []).filter(ts => ts > cutoff);
  if (existingHits.length >= PARTNER_APPLY_MAX_PER_IP) {
    return {
      ok: false,
      status: 429,
      payload: {
        error: `Too many applications submitted from this network. Please wait before trying again.`,
      },
    };
  }
  existingHits.push(now);
  ipRequestLog.set(clientIp, existingHits);

  // 3. Field validation
  const hotelName = String(payload.hotelName || payload.hotel_name || '').trim();
  const destination = String(payload.destination || '').trim().toLowerCase();
  const area = String(payload.area || '').trim();
  const contactName = String(payload.contactName || payload.contact_name || '').trim();
  const rawPhone = String(payload.phone || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();
  const message = String(payload.message || '').trim();

  if (hotelName.length < 3) {
    return { ok: false, status: 400, payload: { error: 'Please enter the hotel or property name (at least 3 characters).' } };
  }
  if (destination.length < 2) {
    return { ok: false, status: 400, payload: { error: 'Please enter or select your destination.' } };
  }
  if (contactName.length < 2) {
    return { ok: false, status: 400, payload: { error: 'Owner or manager contact name is required.' } };
  }
  if (!isValidIndianMobile(rawPhone)) {
    return {
      ok: false,
      status: 400,
      payload: { error: 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).' },
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, status: 400, payload: { error: 'Please enter a valid email address.' } };
  }

  const normalizedPhone = `+91 ${normalizeIndianMobile(rawPhone)}`;
  const hotelKey = hotelName.toLowerCase();

  // 4. Duplicate spam guard (same email OR same IP repeat submission within cooldown)
  // Always returns the SAME non-enumerating message so attackers cannot probe whether an email exists.
  const prevEmailAt = recentEmailLog.get(email);
  if (prevEmailAt && now - prevEmailAt < PARTNER_APPLY_DUPLICATE_WINDOW_MS) {
    return { ok: false, status: 429, payload: { error: GENERIC_COOLDOWN_MESSAGE } };
  }

  const prevIpSub = recentIpSubmissionLog.get(clientIp);
  if (
    prevIpSub &&
    now - prevIpSub.at < PARTNER_APPLY_DUPLICATE_WINDOW_MS &&
    (prevIpSub.count >= 2 || prevIpSub.hotelKey === hotelKey)
  ) {
    return { ok: false, status: 429, payload: { error: GENERIC_COOLDOWN_MESSAGE } };
  }

  const supabase = supabaseClient || getServiceSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      status: 503,
      payload: { error: 'Partner intake database is temporarily unavailable. Please try again later.' },
    };
  }

  // Check recent duplicate email inside partner_applications (non-enumerating neutral response)
  const sinceIso = new Date(now - PARTNER_APPLY_DUPLICATE_WINDOW_MS).toISOString();
  const { data: recentApp } = await supabase
    .from('partner_applications')
    .select('id')
    .ilike('email', email)
    .gte('created_at', sinceIso)
    .limit(1)
    .maybeSingle();

  if (recentApp) {
    recentEmailLog.set(email, now);
    return { ok: false, status: 429, payload: { error: GENERIC_COOLDOWN_MESSAGE } };
  }

  const { data: inserted, error: insertErr } = await supabase
    .from('partner_applications')
    .insert({
      hotel_name: hotelName,
      destination,
      area: area || null,
      contact_name: contactName,
      phone: normalizedPhone,
      email,
      message: message || null,
      status: 'new',
    })
    .select('id, created_at, hotel_name, destination')
    .single();

  if (insertErr) {
    return { ok: false, status: 500, payload: { error: 'Could not save your application. Please try again.' } };
  }

  recentEmailLog.set(email, now);
  recentIpSubmissionLog.set(clientIp, {
    at: now,
    hotelKey,
    count: (prevIpSub && now - prevIpSub.at < PARTNER_APPLY_DUPLICATE_WINDOW_MS ? prevIpSub.count : 0) + 1,
  });

  // 5. Email confirmation to applicant & admin alert (non-blocking if SMTP not configured)
  const emailSender = sendEmailFn || sendEmail;
  if (sendEmailFn || isGmailConfigured()) {
    const portalHint = siteOrigin ? `${siteOrigin.replace(/\/+$/, '')}/partners` : 'AadiYatra';
    await Promise.all([
      emailSender({
        to: email,
        subject: `We received your AadiYatra hotel partner request — ${hotelName}`,
        html: `<p>Hi ${contactName},</p>
          <p>Thank you for applying to list <strong>${hotelName}</strong> (${destination.toUpperCase()}) with AadiYatra.</p>
          <p>Our onboarding team will review your details and reach out <strong>${PARTNER_REPLY_WINDOW}</strong> on <strong>${normalizedPhone}</strong> or email.</p>
          <p>After your verification call, we will send you a partner invite link to complete your 5-step hotel setup (photos, rooms, rates, and documents).</p>
          <p>Warm regards,<br/>AadiYatra Team (${portalHint})</p>`,
      }).catch(() => {}),
      emailSender({
        to: getAdminAlertEmail(),
        subject: `New Hotel Partner Application: ${hotelName} (${destination.toUpperCase()})`,
        html: `<p>A new hotel applied on <strong>/partners</strong> and needs follow-up (${PARTNER_REPLY_WINDOW}):</p>
          <ul>
            <li><strong>Hotel:</strong> ${hotelName}</li>
            <li><strong>Destination:</strong> ${destination}${area ? ` (${area})` : ''}</li>
            <li><strong>Contact:</strong> ${contactName}</li>
            <li><strong>Phone:</strong> ${normalizedPhone}</li>
            <li><strong>Email:</strong> ${email}</li>
            ${message ? `<li><strong>Message:</strong> ${message}</li>` : ''}
          </ul>`,
      }).catch(() => {}),
    ]);
  }

  return {
    ok: true,
    status: 201,
    payload: {
      ok: true,
      applicationId: inserted.id,
      message: GENERIC_SUCCESS_MESSAGE,
      replyWindow: PARTNER_REPLY_WINDOW,
    },
  };
}

// ── ADMIN PARTNER APPLICATIONS & INVITE FLOW ──────────────────────────────────

export async function listAdminPartnerApplications({ status = 'ALL' } = {}) {
  const supabase = getServiceSupabaseClient();
  if (!supabase) return { ok: false, status: 503, error: 'Database not configured.' };

  let query = supabase
    .from('partner_applications')
    .select('*')
    .order('created_at', { ascending: false });

  if (status && status !== 'ALL') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) {
    // Gracefully report if partner_applications migration isn't applied yet
    if (/relation .* does not exist/i.test(error.message)) {
      return { ok: true, migrationNeeded: true, applications: [] };
    }
    return { ok: false, status: 500, error: error.message };
  }

  return { ok: true, migrationNeeded: false, applications: data || [] };
}

export async function updateAdminPartnerApplication(adminUser, id, { status, notes }) {
  const supabase = getServiceSupabaseClient();
  if (!supabase) return { ok: false, status: 503, error: 'Database not configured.' };

  const patch = { handled_by: adminUser.id };
  if (['new', 'contacted', 'invited', 'declined'].includes(status)) {
    patch.status = status;
  }
  if (notes !== undefined) {
    patch.notes = String(notes || '').trim() || null;
  }

  const { data: updated, error } = await supabase
    .from('partner_applications')
    .update(patch)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error || !updated) {
    return { ok: false, status: 404, error: error?.message || 'Application not found.' };
  }

  await writeAuditLog(supabase, {
    actorId: adminUser.id,
    action: 'partner_application_updated',
    entity: 'partner_applications',
    entityId: id,
    diff: patch,
  });

  return { ok: true, application: updated };
}

export async function invitePartnerFromApplication(
  adminUser,
  applicationId,
  { siteOrigin = '' } = {},
  { supabaseClient = null, sendEmailFn = null } = {}
) {
  const supabase = supabaseClient || getServiceSupabaseClient();
  if (!supabase) return { ok: false, status: 503, error: 'Database not configured.' };

  const { data: app, error: appErr } = await supabase
    .from('partner_applications')
    .select('*')
    .eq('id', applicationId)
    .maybeSingle();

  if (appErr || !app) {
    return { ok: false, status: 404, error: appErr?.message || 'Partner application not found.' };
  }

  const email = String(app.email || '').trim().toLowerCase();
  const origin = String(siteOrigin || '').replace(/\/+$/, '');
  const redirectTo = origin ? `${origin}/partner` : '/partner';

  // 1. Ensure draft hotel shell exists
  let hotelId = app.hotel_id || null;
  let hotelSlug = null;

  if (!hotelId) {
    const baseSlug = normalizeSlug(app.hotel_name) || `hotel-${Date.now().toString(36)}`;
    let uniqueSlug = baseSlug;
    const { data: existingSlug } = await supabase
      .from('hotels')
      .select('id')
      .eq('slug', uniqueSlug)
      .maybeSingle();

    if (existingSlug) {
      uniqueSlug = `${uniqueSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }

    const { data: createdHotel, error: hotelErr } = await supabase
      .from('hotels')
      .insert({
        slug: uniqueSlug,
        name: app.hotel_name,
        destination: String(app.destination || '').toLowerCase(),
        area: app.area || null,
        status: 'draft',
        source: 'owner',
        star_verified: false,
        verified_by_team: false,
      })
      .select('id, slug')
      .single();

    if (hotelErr) {
      return { ok: false, status: 400, error: `Could not create draft hotel: ${hotelErr.message}` };
    }
    hotelId = createdHotel.id;
    hotelSlug = createdHotel.slug;

    await supabase.from('hotels_private').upsert({
      hotel_id: hotelId,
      owner_name: app.contact_name,
      owner_phone: app.phone,
      owner_whatsapp: app.phone,
      owner_email: email,
      notes_internal: app.message || `Created from partner application (${app.id}).`,
    });
  }

  // 2. Invite or link Supabase Auth user with role 'hotel_owner'
  let targetUserId = null;
  let actionLink = redirectTo;

  const { data: inviteData, error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(email, {
    redirectTo,
    data: { full_name: app.contact_name, role: 'hotel_owner' },
  });

  if (inviteErr || !inviteData?.user?.id) {
    // Existing user fallback: resolve by email and generate recovery/setup link to /partner
    const { data: listRes } = await supabase.auth.admin.listUsers({ perPage: 200 });
    const existingUser = (listRes?.users || []).find(u => (u.email || '').toLowerCase() === email);
    if (!existingUser) {
      return { ok: false, status: 400, error: inviteErr?.message || 'Failed to invite partner account.' };
    }
    targetUserId = existingUser.id;
    const { data: linkData } = await supabase.auth.admin.generateLink({
      type: 'recovery',
      email,
      options: { redirectTo },
    });
    if (linkData?.properties?.action_link) {
      actionLink = linkData.properties.action_link;
    }
  } else {
    targetUserId = inviteData.user.id;
  }

  // Never downgrade existing admin
  const { data: curProf } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', targetUserId)
    .maybeSingle();

  const nextRole = curProf?.role === 'admin' ? 'admin' : 'hotel_owner';
  await supabase.from('profiles').upsert({
    id: targetUserId,
    role: nextRole,
    full_name: app.contact_name,
    phone: app.phone,
  });

  await supabase.from('hotel_members').upsert({
    hotel_id: hotelId,
    user_id: targetUserId,
  });

  const { data: updatedApp } = await supabase
    .from('partner_applications')
    .update({
      status: 'invited',
      hotel_id: hotelId,
      handled_by: adminUser.id,
    })
    .eq('id', applicationId)
    .select('*')
    .single();

  await writeAuditLog(supabase, {
    actorId: adminUser.id,
    action: 'partner_application_invited',
    entity: 'partner_applications',
    entityId: applicationId,
    diff: { email, hotelId, hotelSlug, nextRole },
  });

  // 3. Branded invite email (also acts as backup/clear explanation alongside Supabase invite mail)
  const emailSender = sendEmailFn || sendEmail;
  if (sendEmailFn || isGmailConfigured()) {
    await emailSender({
      to: email,
      subject: `You are invited to AadiYatra Partner Portal — ${app.hotel_name}`,
      html: `<p>Hi ${app.contact_name},</p>
        <p>Your property <strong>${app.hotel_name}</strong> (${String(app.destination).toUpperCase()}) has been set up as a draft in AadiYatra Partner Portal.</p>
        <p>Click the button/link below to set your password and complete your 5-step hotel checklist (details, rooms &amp; rates, photos, contacts, and submit for review):</p>
        <p><a href="${actionLink}" style="display:inline-block;padding:12px 20px;background:#245C48;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">Open Partner Portal</a></p>
        <p>If the link above asks you to sign in directly later, use <a href="${redirectTo}">${redirectTo}</a>.</p>`,
    }).catch(() => {});
  }

  return {
    ok: true,
    application: updatedApp,
    hotelId,
    ownerUserId: targetUserId,
    redirectTo,
  };
}

// ── OWNER 5-STEP PORTAL ENDPOINTS ─────────────────────────────────────────────

export async function getOwnerPortalHotels(ownerUser) {
  const supabase = getServiceSupabaseClient();
  if (!supabase) return { ok: false, status: 503, error: 'Database not configured.' };

  const { data: links, error: linkErr } = await supabase
    .from('hotel_members')
    .select('hotel_id')
    .eq('user_id', ownerUser.id);

  if (linkErr) return { ok: false, status: 500, error: linkErr.message };
  const hotelIds = (links || []).map(l => l.hotel_id).filter(Boolean);
  if (hotelIds.length === 0) return { ok: true, hotels: [] };

  const [{ data: hotelsRows, error: hErr }, { data: privRows }, { data: ratesRows }, { data: imgsRows }] =
    await Promise.all([
      supabase.from('hotels').select('*').in('id', hotelIds).order('created_at', { ascending: false }),
      supabase.from('hotels_private').select('*').in('hotel_id', hotelIds),
      supabase.from('hotel_rates').select('*').in('hotel_id', hotelIds).order('persons', { ascending: true }),
      supabase.from('hotel_images').select('*').in('hotel_id', hotelIds).order('sort_order', { ascending: true }),
    ]);

  if (hErr) return { ok: false, status: 500, error: hErr.message };

  const signedImages = await signImages(supabase, imgsRows || []);
  const privByHotel = new Map((privRows || []).map(p => [p.hotel_id, p]));
  const ratesByHotel = new Map();
  for (const r of ratesRows || []) {
    const arr = ratesByHotel.get(r.hotel_id) || [];
    arr.push(r);
    ratesByHotel.set(r.hotel_id, arr);
  }
  const imgsByHotel = new Map();
  for (const i of signedImages) {
    const arr = imgsByHotel.get(i.hotel_id) || [];
    arr.push(i);
    imgsByHotel.set(i.hotel_id, arr);
  }

  return {
    ok: true,
    hotels: (hotelsRows || []).map(h => ({
      id: h.id,
      slug: h.slug,
      name: h.name,
      destination: h.destination,
      area: h.area,
      address: h.address,
      location_note: h.location_note,
      star_claim: h.star_claim,
      property_type: h.property_type,
      meal_plan_label: h.meal_plan_label,
      meal_plans: h.meal_plans || [],
      meal_timings: h.meal_timings || null,
      amenities: h.amenities || [],
      notes: h.notes || [],
      status: h.status,
      review_note: h.review_note || null,
      created_at: h.created_at,
      updated_at: h.updated_at,
      privateDetails: privByHotel.get(h.id) || null,
      rates: ratesByHotel.get(h.id) || [],
      images: imgsByHotel.get(h.id) || [],
    })),
  };
}

export async function saveOwnerHotelStep(ownerUser, hotelId, body) {
  const supabase = getServiceSupabaseClient();
  if (!supabase) return { ok: false, status: 503, error: 'Database not configured.' };

  const { data: member } = await supabase
    .from('hotel_members')
    .select('hotel_id')
    .eq('hotel_id', hotelId)
    .eq('user_id', ownerUser.id)
    .maybeSingle();

  if (!member) {
    return { ok: false, status: 403, error: 'You do not have permission to edit this property.' };
  }

  const { data: existing, error: fetchErr } = await supabase
    .from('hotels')
    .select('*')
    .eq('id', hotelId)
    .maybeSingle();

  if (fetchErr || !existing) return { ok: false, status: 404, error: 'Hotel not found.' };

  if (existing.status === 'approved') {
    return {
      ok: false,
      status: 400,
      error: 'Live properties cannot be edited directly here. Contact AadiYatra team to request live changes.',
    };
  }
  if (existing.status === 'suspended') {
    return { ok: false, status: 400, error: 'This listing is currently paused. Contact AadiYatra support.' };
  }

  const submitForReview = Boolean(body?.submitForReview);
  const nextStatus = submitForReview ? 'pending_review' : 'draft';

  const fields = sanitizeHotelPayload({
    ...existing,
    ...body,
    slug: existing.slug,
    star_verified: existing.star_verified,
    verified_by_team: existing.verified_by_team,
    verified_on: existing.verified_on,
    source: 'owner',
  });

  const { data: updated, error: updErr } = await supabase
    .from('hotels')
    .update({
      ...fields,
      status: nextStatus,
      source: 'owner',
    })
    .eq('id', hotelId)
    .select('*')
    .single();

  if (updErr) return { ok: false, status: 400, error: updErr.message };

  if (body?.privateDetails) {
    await supabase.from('hotels_private').upsert({
      hotel_id: hotelId,
      owner_name: body.privateDetails.owner_name || null,
      owner_phone: body.privateDetails.owner_phone || null,
      owner_whatsapp: body.privateDetails.owner_whatsapp || null,
      owner_email: body.privateDetails.owner_email || ownerUser.email || null,
      gst_no: body.privateDetails.gst_no || null,
      registration_no: body.privateDetails.registration_no || null,
      notes_internal: body.privateDetails.notes_internal || null,
    });
  }

  if (Array.isArray(body?.rates)) {
    const incomingIds = new Set(body.rates.map(r => r.id).filter(Boolean));
    const { data: existingRates } = await supabase.from('hotel_rates').select('id').eq('hotel_id', hotelId);
    for (const er of existingRates || []) {
      if (!incomingIds.has(er.id)) {
        await supabase.from('hotel_rates').delete().eq('id', er.id);
      }
    }

    for (const r of body.rates.slice(0, 12)) {
      const persons = Number(r.persons);
      const rate = Number(r.rate_per_person);
      const rooms = Number(r.rooms) || 1;
      if (Number.isInteger(persons) && persons > 0 && Number.isFinite(rate) && rate > 0) {
        await supabase.from('hotel_rates').upsert(
          {
            hotel_id: hotelId,
            occupancy_label: String(r.occupancy_label || `${rooms} Room - ${persons} Persons`),
            rooms,
            persons,
            rate_per_person: rate,
            basis: 'per_person_per_night',
            basis_confirmed: Boolean(r.basis_confirmed),
            includes_tax:
              r.includes_tax === null || r.includes_tax === undefined ? null : Boolean(r.includes_tax),
            season: ['standard', 'peak', 'off'].includes(r.season) ? r.season : 'standard',
            valid_from: r.valid_from || null,
            valid_to: r.valid_to || null,
          },
          { onConflict: 'hotel_id,rooms,persons,season' }
        );
      }
    }
  }

  await writeAuditLog(supabase, {
    actorId: ownerUser.id,
    action: submitForReview ? 'owner_submitted_for_review' : 'owner_saved_draft',
    entity: 'hotels',
    entityId: hotelId,
    diff: { status: nextStatus },
  });

  if (submitForReview && isGmailConfigured()) {
    await sendEmail({
      to: getAdminAlertEmail(),
      subject: `Hotel Ready for Review: ${updated.name} (${updated.destination})`,
      html: `<p>Partner <strong>${ownerUser.email}</strong> submitted <strong>${updated.name}</strong> for review in <strong>/admin</strong>.</p>`,
    }).catch(() => {});
  }

  return { ok: true, hotel: updated };
}

export async function uploadOwnerHotelImage(ownerUser, hotelId, body) {
  const supabase = getServiceSupabaseClient();
  if (!supabase) return { ok: false, status: 503, error: 'Database not configured.' };

  const { data: member } = await supabase
    .from('hotel_members')
    .select('hotel_id')
    .eq('hotel_id', hotelId)
    .eq('user_id', ownerUser.id)
    .maybeSingle();

  if (!member) {
    return { ok: false, status: 403, error: 'You do not have permission to upload photos for this hotel.' };
  }

  const { count } = await supabase
    .from('hotel_images')
    .select('id', { count: 'exact', head: true })
    .eq('hotel_id', hotelId);

  if ((count ?? 0) >= 6) {
    return { ok: false, status: 400, error: 'Maximum of 6 photos reached for partner uploads. Remove an old photo first.' };
  }

  return uploadAndInsertHotelImage({
    supabase,
    hotelId,
    actorId: ownerUser.id,
    body: { ...body, source: 'hotel-provided' },
    forcePending: true,
  });
}

export async function deleteOwnerHotelImage(ownerUser, hotelId, imageId) {
  const supabase = getServiceSupabaseClient();
  if (!supabase) return { ok: false, status: 503, error: 'Database not configured.' };

  const { data: member } = await supabase
    .from('hotel_members')
    .select('hotel_id')
    .eq('hotel_id', hotelId)
    .eq('user_id', ownerUser.id)
    .maybeSingle();

  if (!member) {
    return { ok: false, status: 403, error: 'Permission denied.' };
  }

  const { data: img } = await supabase
    .from('hotel_images')
    .select('id, storage_path')
    .eq('id', imageId)
    .eq('hotel_id', hotelId)
    .maybeSingle();

  if (!img) return { ok: false, status: 404, error: 'Photo not found.' };

  await supabase.storage.from('hotel-photos').remove([img.storage_path]).catch(() => {});
  const { error: delErr } = await supabase.from('hotel_images').delete().eq('id', imageId).eq('hotel_id', hotelId);
  if (delErr) return { ok: false, status: 500, error: delErr.message };

  await writeAuditLog(supabase, {
    actorId: ownerUser.id,
    action: 'owner_image_deleted',
    entity: 'hotel_images',
    entityId: imageId,
    diff: { hotelId },
  });

  return { ok: true };
}
