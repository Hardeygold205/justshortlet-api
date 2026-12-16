import { sendContactInquiry } from "../../services/mail.service.js";
import { STATUS_CODES } from "../../constants/statusCode.js";
import AppError from "../../utils/AppError.js";

export const submitContact = async ({ name, email, message, website }) => {
  // Honeypot filled in => a bot. Pretend it worked, send nothing.
  if (website) return;

  try {
    await sendContactInquiry({ name, email, message });
  } catch (err) {
    console.error("Contact mail error:", err.code, err.message);
    throw new AppError(
      "We couldn't send your message right now. Please try again or email us directly.",
      STATUS_CODES.INTERNAL_SERVER_ERROR,
    );
  }
};
