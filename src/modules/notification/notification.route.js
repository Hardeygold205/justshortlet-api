import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import {
  listNotificationsSchema,
  notificationIdSchema,
  registerDeviceSchema,
  removeDeviceSchema,
} from "../../schema/notification.schema.js";
import {
  listHandler,
  markAllReadHandler,
  markReadHandler,
  pushConfigHandler,
  registerDeviceHandler,
  removeDeviceHandler,
  streamHandler,
  unreadCountHandler,
} from "./notification.controller.js";

const router = Router();
router.use(authenticate);

router.get("/", validate(listNotificationsSchema), listHandler);
router.get("/unread-count", unreadCountHandler);
router.get("/stream", streamHandler);
router.get("/push-config", pushConfigHandler);
router.post("/read-all", markAllReadHandler);
router.post("/devices", validate(registerDeviceSchema), registerDeviceHandler);
router.delete("/devices", validate(removeDeviceSchema), removeDeviceHandler);
router.patch("/:id/read", validate(notificationIdSchema), markReadHandler);

export default router;
