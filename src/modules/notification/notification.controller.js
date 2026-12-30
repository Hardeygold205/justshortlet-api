import asyncHandler from "../../utils/asyncHandler.js";
import ENV from "../../config/env.js";
import { STATUS_CODES } from "../../constants/statusCode.js";
import { successResponse } from "../../utils/response.js";
import { openStream } from "./notification.stream.js";
import { countUnread, listNotifications, markAllRead, markRead, registerDevice, removeDevice } from "./notification.service.js";

export const listHandler = asyncHandler(async (req, res) => {
  const result = await listNotifications(req.user.id, req.validatedQuery);
  return successResponse(res, STATUS_CODES.OK, "Notifications fetched successfully", result);
});

export const unreadCountHandler = asyncHandler(async (req, res) =>
  successResponse(res, STATUS_CODES.OK, "Unread count fetched", { unread: await countUnread(req.user.id) }),
);

export const markReadHandler = asyncHandler(async (req, res) =>
  successResponse(res, STATUS_CODES.OK, "Marked as read", await markRead(req.user.id, req.params.id)),
);

export const markAllReadHandler = asyncHandler(async (req, res) =>
  successResponse(res, STATUS_CODES.OK, "All notifications marked as read", await markAllRead(req.user.id)),
);

export const registerDeviceHandler = asyncHandler(async (req, res) => {
  await registerDevice(req.user.id, req.body);
  return successResponse(res, STATUS_CODES.OK, "Device registered", null);
});

export const removeDeviceHandler = asyncHandler(async (req, res) => {
  await removeDevice(req.user.id, req.body.token);
  return successResponse(res, STATUS_CODES.OK, "Device removed", null);
});

export const pushConfigHandler = asyncHandler(async (req, res) =>
  successResponse(res, STATUS_CODES.OK, "Push config", { vapidPublicKey: ENV.VAPID_PUBLIC_KEY ?? null }),
);

export const streamHandler = (req, res) => openStream(req.user.id, req, res);
