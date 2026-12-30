import { prisma } from "../../config/prisma.js";
import AppError from "../../utils/AppError.js";
import { STATUS_CODES } from "../../constants/statusCode.js";
import { publish } from "./notification.stream.js";
import { sendPush } from "./push.service.js";

const buildPagination = (total, page, limit, resultCount) => ({
  total,
  totalPages: Math.ceil(total / limit),
  currentPage: page,
  limit,
  hasNextPage: (page - 1) * limit + resultCount < total,
  hasPrevPage: page > 1,
});

export const countUnread = (userId) => prisma.notification.count({ where: { userId, readAt: null } });

/**
 * Create a notification for one user, push it live to their open tabs (SSE) and to their devices.
 * Never throws: callers (booking, property, user flows) must not fail because a notification did.
 */
export const notify = async ({ userId, type, title, body, data = {}, push = true }) => {
  if (!userId) return null;
  try {
    const notification = await prisma.notification.create({ data: { userId, type, title, body, data } });
    const unread = await countUnread(userId);
    publish(userId, "notification", { notification, unread });
    if (push) void sendPush(userId, { title, body, data: { ...data, type, notificationId: notification.id }, badge: unread });
    return notification;
  } catch (err) {
    console.error("notify failed:", err.message);
    return null;
  }
};

export const notifyMany = (userIds, payload) => Promise.all([...new Set(userIds.filter(Boolean))].map((userId) => notify({ ...payload, userId })));

export const listNotifications = async (userId, { page = 1, limit = 20, unread = false } = {}) => {
  const where = { userId, ...(unread && { readAt: null }) };
  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, take: limit, skip: (page - 1) * limit }),
    prisma.notification.count({ where }),
    countUnread(userId),
  ]);
  return { notifications, unread: unreadCount, pagination: buildPagination(total, page, limit, notifications.length) };
};

export const markRead = async (userId, id) => {
  const { count } = await prisma.notification.updateMany({ where: { id, userId, readAt: null }, data: { readAt: new Date() } });
  if (!count) {
    const exists = await prisma.notification.findFirst({ where: { id, userId }, select: { id: true } });
    if (!exists) throw new AppError("Notification not found", STATUS_CODES.NOT_FOUND);
  }
  const unread = await countUnread(userId);
  publish(userId, "unread", { unread }); // keeps the bell in sync across the user's other tabs/devices
  return { unread };
};

export const markAllRead = async (userId) => {
  await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  publish(userId, "unread", { unread: 0 });
  return { unread: 0 };
};

export const registerDevice = async (userId, { kind, token, keys, platform }) => {
  // A token belongs to one user at a time: signing in on a shared phone moves it to the new account.
  await prisma.pushDevice.upsert({
    where: { token },
    update: { userId, kind, keys: keys ?? undefined, platform, lastUsedAt: new Date() },
    create: { userId, kind, token, keys, platform },
  });
};

export const removeDevice = (userId, token) => prisma.pushDevice.deleteMany({ where: { userId, token } });
