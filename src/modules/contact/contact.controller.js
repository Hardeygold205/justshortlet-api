import asyncHandler from "../../utils/asyncHandler.js";
import { STATUS_CODES } from "../../constants/statusCode.js";
import { successResponse } from "../../utils/response.js";
import { submitContact } from "./contact.service.js";

export const submitContactHandler = asyncHandler(async (req, res) => {
  await submitContact(req.body);
  return successResponse(res, STATUS_CODES.OK, "Message sent", null);
});
