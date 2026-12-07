import { prisma } from "../config/prisma.js";
import ENV from "../config/env.js";
import { sendMail } from "./mail.service.js";

const esc = (v = "") =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const fmtNaira = (n) => `₦${Number(n).toLocaleString("en-NG")}`;

const displayName = (user) =>
  user?.profile?.firstName || user?.email?.split("@")[0] || "there";

const layout = (title, bodyHtml, cta) => `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111">
    <h2 style="margin:0 0 16px">${esc(title)}</h2>
    ${bodyHtml}
    ${
      cta
        ? `<p style="margin:24px 0"><a href="${cta.url}" style="background:#111;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;display:inline-block">${esc(cta.label)}</a></p>`
        : ""
    }
    <p style="color:#888;font-size:12px;margin-top:32px">JustShortlet · verified shortlets in Abuja</p>
  </div>`;

const summaryHtml = (booking, { forHost = false } = {}) => {
  const rows = [
    ["Property", booking.property.title],
    ["Check-in", fmtDate(booking.checkIn)],
    ["Check-out", fmtDate(booking.checkOut)],
    ["Nights", booking.nights],
    ["Guests", booking.guests],
    forHost
      ? ["Stay value", fmtNaira(booking.subtotal)]
      : ["Total", fmtNaira(booking.total)],
  ];
  return `<table style="width:100%;border-collapse:collapse;margin:12px 0">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 0;color:#666">${k}</td><td style="padding:6px 0;text-align:right"><strong>${esc(v)}</strong></td></tr>`,
    )
    .join("")}</table>`;
};

const summaryText = (booking, opts) =>
  [
    `Property: ${booking.property.title}`,
    `Check-in: ${fmtDate(booking.checkIn)}`,
    `Check-out: ${fmtDate(booking.checkOut)}`,
    `Nights: ${booking.nights}`,
    `Guests: ${booking.guests}`,
    opts?.forHost
      ? `Stay value: ${fmtNaira(booking.subtotal)}`
      : `Total: ${fmtNaira(booking.total)}`,
  ].join("\n");

const getHost = (hostId) =>
  prisma.user.findUnique({
    where: { id: hostId },
    select: {
      email: true,
      profile: { select: { firstName: true, lastName: true } },
    },
  });

const guestLink = (id) => `${ENV.WEB_URL}/bookings/${id}`;
const hostLink = (id) => `${ENV.WEB_URL}/host/bookings/${id}`;

/**
 * Sends one email. Never throws — booking emails must not break the request.
 */
const deliver = async ({
  to,
  subject,
  intro,
  booking,
  forHost = false,
  note = null,
  cta,
}) => {
  if (!to) return;
  try {
    const noteHtml = note
      ? `<p style="background:#f5f5f5;padding:12px;border-radius:6px"><strong>Note:</strong> ${esc(note)}</p>`
      : "";
    await sendMail({
      to,
      subject,
      text: `${intro}\n\n${summaryText(booking, { forHost })}${note ? `\n\nNote: ${note}` : ""}\n\n${cta.url}`,
      html: layout(
        subject,
        `<p>${esc(intro)}</p>${summaryHtml(booking, { forHost })}${noteHtml}`,
        cta,
      ),
    });
  } catch (err) {
    console.error(`Booking email failed (${subject} → ${to}):`, err.message);
  }
};

// ── public API ──────────────────────────────

export const sendBookingCreatedEmails = async (booking) => {
  const host = await getHost(booking.property.hostId);
  const instant = booking.status === "CONFIRMED";
  const title = booking.property.title;

  await Promise.all([
    deliver({
      to: host?.email,
      subject: instant
        ? `New confirmed booking: ${title}`
        : `New booking request: ${title}`,
      intro: instant
        ? `Hi ${displayName(host)}, ${displayName(booking.user)} just booked ${title} (instant booking).`
        : `Hi ${displayName(host)}, ${displayName(booking.user)} has requested to book ${title}. Please confirm or reject it.`,
      booking,
      forHost: true,
      note: booking.guestNote,
      cta: {
        label: instant ? "View booking" : "Review request",
        url: hostLink(booking.id),
      },
    }),
    deliver({
      to: booking.user.email,
      subject: instant
        ? `Booking confirmed: ${title}`
        : `Booking request sent: ${title}`,
      intro: instant
        ? `Hi ${displayName(booking.user)}, your booking is confirmed.`
        : `Hi ${displayName(booking.user)}, your request has been sent to the host. We'll email you as soon as they respond.`,
      booking,
      cta: { label: "View booking", url: guestLink(booking.id) },
    }),
  ]);
};

export const sendBookingConfirmedEmail = async (booking) =>
  deliver({
    to: booking.user.email,
    subject: `Booking confirmed: ${booking.property.title}`,
    intro: `Hi ${displayName(booking.user)}, good news — the host confirmed your booking.`,
    booking,
    note: booking.hostNote,
    cta: { label: "View booking", url: guestLink(booking.id) },
  });

export const sendBookingRejectedEmail = async (booking) =>
  deliver({
    to: booking.user.email,
    subject: `Booking request declined: ${booking.property.title}`,
    intro: `Hi ${displayName(booking.user)}, unfortunately the host couldn't accept your request. You haven't been charged.`,
    booking,
    note: booking.hostNote,
    cta: { label: "Find another stay", url: `${ENV.WEB_URL}/properties` },
  });

export const sendBookingCancelledEmails = async (booking) => {
  const host = await getHost(booking.property.hostId);
  const by = booking.cancelledBy;
  const title = booking.property.title;
  const subject = `Booking cancelled: ${title}`;

  const jobs = [];
  if (by !== "GUEST") {
    jobs.push(
      deliver({
        to: booking.user.email,
        subject,
        intro: `Hi ${displayName(booking.user)}, your booking was cancelled${by === "HOST" ? " by the host" : ""}.`,
        booking,
        note: booking.cancellationReason,
        cta: { label: "View booking", url: guestLink(booking.id) },
      }),
    );
  } else {
    jobs.push(
      deliver({
        to: booking.user.email,
        subject,
        intro: `Hi ${displayName(booking.user)}, your cancellation has been received.`,
        booking,
        cta: { label: "View booking", url: guestLink(booking.id) },
      }),
    );
  }
  if (by !== "HOST") {
    jobs.push(
      deliver({
        to: host?.email,
        subject,
        intro: `Hi ${displayName(host)}, a booking for ${title} was cancelled${by === "GUEST" ? " by the guest" : ""}. The dates are open again.`,
        booking,
        forHost: true,
        note: booking.cancellationReason,
        cta: { label: "View booking", url: hostLink(booking.id) },
      }),
    );
  }
  await Promise.all(jobs);
};

export const sendPaymentReceivedEmails = async (booking, payment) => {
  const host = await getHost(booking.property.hostId);
  const title = booking.property.title;

  await Promise.all([
    deliver({
      to: booking.user.email,
      subject: `Payment received: ${title}`,
      intro: `Hi ${displayName(booking.user)}, we received your payment of ${fmtNaira(payment.amount)} (ref ${payment.reference}).`,
      booking,
      cta: { label: "View booking", url: guestLink(booking.id) },
    }),
    deliver({
      to: host?.email,
      subject: `Guest payment received: ${title}`,
      intro: `Hi ${displayName(host)}, ${displayName(booking.user)} has paid for their stay at ${title}.`,
      booking,
      forHost: true,
      cta: { label: "View booking", url: hostLink(booking.id) },
    }),
  ]);
};
