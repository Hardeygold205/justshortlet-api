import asyncHandler from "../../utils/asyncHandler.js";
import { STATUS_CODES } from "../../constants/statusCode.js";
import { successResponse } from "../../utils/response.js";
import { getAdminStats } from "./admin-stats.service.js";

export const getAdminStatsHandler = asyncHandler(async (req, res) => {
  const stats = await getAdminStats();
  return successResponse(
    res,
    STATUS_CODES.OK,
    "Stats fetched successfully",
    stats,
  );
});
