/**
 * Free Gmail SMTP Email Service (via Nodemailer)
 * Uses a free Google App Password (smtp.gmail.com:465 SSL).
 * Never exposes credentials to the client and fails gracefully without blocking bookings.
 */

import nodemailer from 'nodemailer';

let cachedTransporter = null;
let cachedCredKey = '';

export function isGmailConfigured() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

export function getAdminAlertEmail() {
  return (process.env.ADMIN_ALERT_EMAIL || process.env.GMAIL_USER || '').trim();
}

function getTransporter() {
  const user = (process.env.GMAIL_USER || '').trim();
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!user || !pass) return null;

  const credKey = `${user}:${pass.slice(0, 4)}`;
  if (cachedTransporter && cachedCredKey === credKey) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  cachedCredKey = credKey;
  return cachedTransporter;
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapEmailLayout({ title, subtitle, bodyHtml }) {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#f7f7f7; padding:24px; color:#222222;">
      <div style="max-width:600px; margin:0 auto; background:#ffffff; border:1px solid #ebebeb; border-radius:16px; overflow:hidden;">
        <div style="background:#245C48; color:#ffffff; padding:20px 24px;">
          <div style="font-size:13px; letter-spacing:0.06em; text-transform:uppercase; opacity:0.85;">Rawaana · Himachal &amp; Uttarakhand</div>
          <h1 style="margin:6px 0 0; font-size:20px; line-height:1.3;">${escapeHtml(title)}</h1>
          ${subtitle ? `<p style="margin:6px 0 0; font-size:14px; opacity:0.9;">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <div style="padding:24px; font-size:15px; line-height:1.6;">
          ${bodyHtml}
        </div>
        <div style="padding:16px 24px; background:#f7f7f7; border-top:1px solid #ebebeb; font-size:12px; color:#5e5e5e;">
          Rawaana Travel Support · Phone / WhatsApp: +91 8929960060 · ${escapeHtml(process.env.GMAIL_USER || 'contact@rawaana.in')}
        </div>
      </div>
    </div>
  `;
}

export async function sendEmail({ to, subject, html, text }) {
  if (!to) {
    return { sent: false, skipped: true, reason: 'No recipient address provided' };
  }
  const transporter = getTransporter();
  if (!transporter) {
    return {
      sent: false,
      skipped: true,
      reason: 'GMAIL_USER or GMAIL_APP_PASSWORD is not configured in environment variables.',
    };
  }

  try {
    const info = await transporter.sendMail({
      from: `"Rawaana Travel" <${process.env.GMAIL_USER}>`,
      to,
      subject,
      text: text || subject,
      html,
    });
    return { sent: true, messageId: info.messageId, recipient: to };
  } catch (err) {
    console.error('[Gmail SMTP] Failed to send email:', err.message);
    return { sent: false, error: err.message, recipient: to };
  }
}

export async function sendCabRequestEmails(booking) {
  const adminTo = getAdminAlertEmail();
  const fareText = booking.quotedPricing?.totalFare
    ? `₹${Number(booking.quotedPricing.totalFare).toLocaleString('en-IN')} (All-inclusive estimate)`
    : 'Custom route — Operations Quote Required';

  const summaryRows = `
    <table style="width:100%; border-collapse:collapse; margin:16px 0; font-size:14px;">
      <tr><td style="padding:8px 0; border-bottom:1px solid #ebebeb; color:#5e5e5e;">Reference ID</td><td style="padding:8px 0; border-bottom:1px solid #ebebeb; font-weight:700; text-align:right;">${escapeHtml(booking.referenceId)}</td></tr>
      <tr><td style="padding:8px 0; border-bottom:1px solid #ebebeb; color:#5e5e5e;">Route</td><td style="padding:8px 0; border-bottom:1px solid #ebebeb; font-weight:600; text-align:right;">${escapeHtml(booking.pickup)} → ${escapeHtml(booking.destination)} (${escapeHtml(booking.journeyType)})</td></tr>
      <tr><td style="padding:8px 0; border-bottom:1px solid #ebebeb; color:#5e5e5e;">Travel Date</td><td style="padding:8px 0; border-bottom:1px solid #ebebeb; font-weight:600; text-align:right;">${escapeHtml(booking.travelDate)}${booking.returnDate ? ` → ${escapeHtml(booking.returnDate)}` : ''} (${escapeHtml(booking.pickupTime)})</td></tr>
      <tr><td style="padding:8px 0; border-bottom:1px solid #ebebeb; color:#5e5e5e;">Vehicle</td><td style="padding:8px 0; border-bottom:1px solid #ebebeb; font-weight:600; text-align:right;">${escapeHtml(booking.vehicleCategoryName)} (${booking.totalPassengers} Guests)</td></tr>
      <tr><td style="padding:8px 0; color:#5e5e5e;">Quoted Fare</td><td style="padding:8px 0; font-weight:700; color:#245C48; text-align:right;">${escapeHtml(fareText)}</td></tr>
    </table>
  `;

  const results = { admin: null, customer: null };

  if (adminTo) {
    results.admin = await sendEmail({
      to: adminTo,
      subject: `[New Cab Request] ${booking.referenceId}: ${booking.pickup} → ${booking.destination}`,
      html: wrapEmailLayout({
        title: `New Cab Request: ${booking.referenceId}`,
        subtitle: `${booking.customerDetails.name} · ${booking.customerDetails.phone}`,
        bodyHtml: `
          <p style="margin:0 0 12px;">A customer submitted a private outstation cab request. Current status: <strong>Request Received</strong> (verification required before confirmation).</p>
          ${summaryRows}
          <div style="background:#f7f7f7; border-radius:12px; padding:14px; font-size:14px;">
            <strong>Customer Contact:</strong><br/>
            Name: ${escapeHtml(booking.customerDetails.name)}<br/>
            Phone: ${escapeHtml(booking.customerDetails.phone)}<br/>
            Email: ${escapeHtml(booking.customerDetails.email)}<br/>
            ${booking.specialNotes ? `<br/><strong>Notes:</strong> ${escapeHtml(booking.specialNotes)}` : ''}
          </div>
          <p style="margin:16px 0 0; font-size:13px; color:#5e5e5e;">Open <strong>/admin/cabs</strong> on your site to verify supplier rate, update final quotation, and assign a driver.</p>
        `,
      }),
    });
  }

  if (booking.customerDetails?.email) {
    results.customer = await sendEmail({
      to: booking.customerDetails.email,
      subject: `Rawaana Cab Request Received (${booking.referenceId})`,
      html: wrapEmailLayout({
        title: 'We received your private cab request',
        subtitle: `Reference ${booking.referenceId}`,
        bodyHtml: `
          <p style="margin:0 0 12px;">Hi ${escapeHtml(booking.customerDetails.name)},</p>
          <p style="margin:0 0 12px;">Thank you for submitting your private cab request with Rawaana. <strong>Your cab is not automatically confirmed yet</strong>—our operations team is checking local vehicle availability, road permits, and finalizing your all-inclusive quotation.</p>
          ${summaryRows}
          <p style="margin:12px 0 0;">You can track status anytime under <strong>My Bookings</strong> at <a href="https://rawaana.in/my-bookings" style="color:#245C48;">rawaana.in/my-bookings</a>. Driver name, phone number, and vehicle registration will be shared once confirmed and assigned.</p>
        `,
      }),
    });
  }

  return results;
}

export async function sendCabStatusUpdateEmail({ booking, eventType, customerMessage }) {
  const adminTo = getAdminAlertEmail();
  const custEmail = booking.customerDetails?.email;
  const results = { customer: null, admin: null };

  // Driver details section only included if assigned
  const driverHtml =
    booking.status === 'Driver Assigned' && booking.driverAssignment?.driverName
      ? `
      <div style="background:#E8F0EC; border:1px solid #245C48; border-radius:12px; padding:16px; margin:16px 0; font-size:14px;">
        <strong style="color:#245C48; display:block; margin-bottom:8px;">Assigned Driver &amp; Vehicle Details</strong>
        Driver Name: <strong>${escapeHtml(booking.driverAssignment.driverName)}</strong><br/>
        Driver Phone: <strong>${escapeHtml(booking.driverAssignment.driverPhone)}</strong><br/>
        Vehicle Registration: <strong>${escapeHtml(booking.driverAssignment.vehicleRegNumber)}</strong><br/>
        Vehicle Model: <strong>${escapeHtml(booking.driverAssignment.assignedVehicleModel)}</strong>
      </div>
    `
      : '';

  if (custEmail) {
    results.customer = await sendEmail({
      to: custEmail,
      subject: `[${booking.referenceId}] Booking Update: ${booking.status}`,
      html: wrapEmailLayout({
        title: `Booking Update: ${booking.status}`,
        subtitle: `${booking.pickup} → ${booking.destination} (${booking.referenceId})`,
        bodyHtml: `
          <p style="margin:0 0 12px;">Hi ${escapeHtml(booking.customerDetails.name)},</p>
          <p style="margin:0 0 12px;">${escapeHtml(customerMessage)}</p>
          ${
            booking.status === 'Awaiting Customer Approval' && booking.revisedQuotation
              ? `<div style="background:#FFF8E6; border:1px solid #F0D58A; border-radius:12px; padding:14px; margin:14px 0;">
                  <strong>Updated All-Inclusive Fare: ₹${Number(booking.revisedQuotation.amount).toLocaleString('en-IN')}</strong><br/>
                  <span style="font-size:13px;">Please open <a href="https://rawaana.in/my-bookings" style="color:#245C48;"><strong>My Bookings</strong> on Rawaana</a> to approve this quotation before confirmation.</span>
                </div>`
              : ''
          }
          ${driverHtml}
          <p style="margin:14px 0 0; font-size:14px; color:#5e5e5e;">Travel Date: ${escapeHtml(booking.travelDate)} · Agreed Stops: ${escapeHtml((booking.agreedStops || []).join(', '))}</p>
        `,
      }),
    });
  }

  // Also alert admin when customer takes action (approves quote or cancels)
  if (adminTo && (eventType === 'customer_approved_quote' || eventType === 'customer_cancelled')) {
    results.admin = await sendEmail({
      to: adminTo,
      subject: `[${booking.referenceId}] Customer Update: ${booking.status}`,
      html: wrapEmailLayout({
        title: `Customer Action on ${booking.referenceId}`,
        subtitle: `${booking.customerDetails.name} · ${booking.status}`,
        bodyHtml: `<p>${escapeHtml(customerMessage)}</p>`,
      }),
    });
  }

  return results;
}

export async function sendPackageInquiryEmails(inquiry) {
  const adminTo = getAdminAlertEmail();
  const results = { admin: null, customer: null };

  if (adminTo) {
    results.admin = await sendEmail({
      to: adminTo,
      subject: `[Package Inquiry] ${inquiry.packageName} — ${inquiry.name} (${inquiry.phone})`,
      html: wrapEmailLayout({
        title: `New Tour Package Inquiry: ${inquiry.packageName}`,
        subtitle: `${inquiry.name} · ${inquiry.phone}`,
        bodyHtml: `
          <p><strong>Package:</strong> ${escapeHtml(inquiry.packageName)} (${escapeHtml(inquiry.durationText)})</p>
          <p><strong>Pickup City &amp; State:</strong> ${escapeHtml(inquiry.pickupCity)}</p>
          <p><strong>Ending / Drop Location:</strong> ${escapeHtml(inquiry.dropCity || `Same as Pickup (${inquiry.pickupCity})`)}</p>
          <p><strong>Travel Date:</strong> ${escapeHtml(inquiry.travelDate || 'Flexible')}</p>
          <p><strong>Travellers:</strong> ${escapeHtml(inquiry.travellersSummary)}</p>
          <p><strong>Reference Quote (Delhi/Chandigarh base):</strong> ₹${Number(inquiry.pricePerPerson).toLocaleString('en-IN')} / person (₹${Number(inquiry.totalPartyPrice).toLocaleString('en-IN')} total)</p>
          <p><strong>Customisations:</strong> ${escapeHtml(inquiry.selectedSummary)}</p>
          <hr style="border:none; border-top:1px solid #ebebeb; margin:16px 0;" />
          <p><strong>Name:</strong> ${escapeHtml(inquiry.name)}<br/>
          <strong>Phone:</strong> ${escapeHtml(inquiry.phone)}<br/>
          <strong>Email:</strong> ${escapeHtml(inquiry.email || 'Not provided')}<br/>
          <strong>Special Requests:</strong> ${escapeHtml(inquiry.specialRequests || 'None')}</p>
        `,
      }),
    });
  }

  if (inquiry.email) {
    results.customer = await sendEmail({
      to: inquiry.email,
      subject: `Rawaana Package Inquiry Received — ${inquiry.packageName}`,
      html: wrapEmailLayout({
        title: 'We received your holiday package inquiry',
        subtitle: inquiry.packageName,
        bodyHtml: `
          <p>Hi ${escapeHtml(inquiry.name)},</p>
          <p>Thank you for inquiring about <strong>${escapeHtml(inquiry.packageName)}</strong>. Our Himalayan planner will verify category hotel availability &amp; pickup route (${escapeHtml(inquiry.pickupCity)}, same ending city) and contact you at <strong>${escapeHtml(inquiry.phone)}</strong>.</p>
          <p><strong>Reference Estimate (Delhi/Chandigarh base):</strong> ₹${Number(inquiry.totalPartyPrice).toLocaleString('en-IN')} for ${escapeHtml(inquiry.travellersSummary)}. Once your final booking is confirmed, we will email your complete <strong>Itinerary PDF</strong> containing all confirmed hotel names and cab details.</p>
        `,
      }),
    });
  }

  return results;
}
