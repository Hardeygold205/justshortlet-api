import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { getAdminStatsHandler } from "./admin-stats.controller.js";

const router = Router();

router.get(
  "/",
  authenticate,
  requireRole("ADMIN", "SUPER_ADMIN"),
  getAdminStatsHandler,
);

export default router;
