import nodemailer from "nodemailer";
import ENV from "../config/env.js";
import { STATUS_CODES } from "../constants/statusCode.js";
import AppError from "../utils/AppError.js";

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: ENV.SMTP_HOST,
    port: Number(ENV.SMTP_PORT),
    secure: [465, 2465].includes(Number(ENV.SMTP_PORT)),
    auth: {
      user: ENV.SMTP_USER,
      pass: ENV.SMTP_PASS,
    },
  });
  return transporter;
};

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function baseLayout({ title, preheader = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f5f4f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#171717;">
  <span style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</span>
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;padding:32px;border:1px solid rgba(0,0,0,0.08);">
          <tr>
            <td style="padding-bottom:20px;border-bottom:1px solid rgba(0,0,0,0.06);">
              <strong style="font-size:18px;letter-spacing:-0.02em;">JustShortlet</strong>
            </td>
          </tr>
          <tr>
            <td style="padding-top:24px;font-size:15px;line-height:1.6;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding-top:28px;margin-top:28px;border-top:1px solid rgba(0,0,0,0.06);font-size:12px;color:#737373;">
              JustShortlet · Abuja Shortlets &amp; Verified Stays
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export const sendMail = async ({ to, subject, text, html, replyTo }) => {
  if (!ENV.SMTP_HOST || !ENV.SMTP_PASS) {
    console.log(`[DEV MAIL] to=${to} | ${subject}\n${text}`);
    return;
  }
  await getTransporter().sendMail({
    from: ENV.SMTP_FROM,
    to,
    replyTo,
    subject,
    text,
    html,
  });
};

export const sendEmailOtp = async (email, code) => {
  try {
    // @ts-ignore
    await sendMail({
      to: email,
      subject: "Your JustShortlet verification code",
      text: `Your JustShortlet verification code is ${code}. It expires in 5 minutes.`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px">
          <h2 style="margin:0 0 12px">Verify your email</h2>
          <p>Use the code below to complete your verification:</p>
          <p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:20px 0">${code}</p>
          <p style="color:#666">This code expires in 5 minutes. If you didn't request it, you can ignore this email.</p>
        </div>`,
    });
  } catch (err) {
    console.error("Mail error:", err.message);
    throw new AppError(
      "Failed to send email. Please try again.",
      STATUS_CODES.INTERNAL_SERVER_ERROR,
    );
  }
};

const oneLine = (v = "") =>
  String(v)
    .replace(/[\r\n]+/g, " ")
    .trim();

export function contactInquiryEmailTemplate({ name, email, message }) {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br/>");

  const html = baseLayout({
    title: `New contact message from ${oneLine(name)}`, // baseLayout escapes these
    preheader: `${oneLine(name)} (${email}) sent a message via JustShortlet.`,
    bodyHtml: `
      <p style="margin:0 0 16px;">You received a new message from the <strong>JustShortlet</strong> contact form.</p>
      <p style="margin:0 0 16px;font-size:14px;color:#404040;">
        <strong>Name:</strong> ${safeName}<br/>
        <strong>Email:</strong> <a href="mailto:${safeEmail}" style="color:#171717;">${safeEmail}</a>
      </p>
      <div style="background:#f9f8f6;border:1px solid rgba(0,0,0,0.06);border-radius:12px;padding:16px;font-size:14px;color:#171717;">
        ${safeMessage}
      </div>
    `,
  });

  const text = `New Contact Message — JustShortlet\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}`;

  return {
    subject: `[Contact] Message from ${oneLine(name)}`,
    html,
    text,
  };
}

export const sendContactInquiry = async (payload) => {
  const { subject, html, text } = contactInquiryEmailTemplate(payload);
  await sendMail({
    to: ENV.CONTACT_INBOX_EMAIL,
    subject,
    text,
    html,
    replyTo: payload.email,
  });
};
