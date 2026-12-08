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

/**
 * Low-level sender. Throws on failure; falls back to console when SMTP isn't configured.
 */
export const sendMail = async ({ to, subject, text, html }) => {
  if (!ENV.SMTP_HOST || !ENV.SMTP_PASS) {
    console.log(`[DEV MAIL] to=${to} | ${subject}\n${text}`);
    return;
  }
  await getTransporter().sendMail({
    from: ENV.SMTP_FROM,
    to,
    subject,
    text,
    html,
  });
};

export const sendEmailOtp = async (email, code) => {
  try {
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
