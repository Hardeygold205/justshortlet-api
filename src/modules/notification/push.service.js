import { prisma } from "../../config/prisma.js";
import ENV from "../../config/env.js";

const EXPO_URL = "https://exp.host/--/api/v2/push/send";
let webpushPromise = null;

const getWebPush = async () => {
  if (!ENV.VAPID_PUBLIC_KEY || !ENV.VAPID_PRIVATE_KEY) return null;
  webpushPromise ??= import("web-push").then((m) => {
    const wp = m.default ?? m;
    wp.setVapidDetails(ENV.VAPID_SUBJECT, ENV.VAPID_PUBLIC_KEY, ENV.VAPID_PRIVATE_KEY);
    return wp;
  }).catch((err) => { console.error("web-push unavailable:", err.message); return null; });
  return webpushPromise;
};

const dropDevices = (tokens) =>
  tokens.length ? prisma.pushDevice.deleteMany({ where: { token: { in: tokens } } }).catch(() => {}) : null;

const sendExpo = async (devices, { title, body, data, badge }) => {
  const messages = devices.map((d) => ({ to: d.token, title, body, data, badge, sound: "default", priority: "high", channelId: "default" }));
  const dead = [];
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const res = await fetch(EXPO_URL, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...(ENV.EXPO_ACCESS_TOKEN && { Authorization: `Bearer ${ENV.EXPO_ACCESS_TOKEN}` }) },
      body: JSON.stringify(chunk),
    });
    const json = await res.json().catch(() => ({}));
    (json.data ?? []).forEach((t, idx) => { if (t.status === "error" && t.details?.error === "DeviceNotRegistered") dead.push(chunk[idx].to); });
  }
  await dropDevices(dead);
};

const sendWeb = async (devices, payload) => {
  const wp = await getWebPush();
  if (!wp) return;
  const dead = [];
  await Promise.allSettled(devices.map(async (d) => {
    try {
      await wp.sendNotification({ endpoint: d.token, keys: d.keys }, JSON.stringify(payload));
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) dead.push(d.token);
      else console.error("Web push failed:", err.statusCode ?? err.message);
    }
  }));
  await dropDevices(dead);
};

export const sendPush = async (userId, payload) => {
  try {
    const devices = await prisma.pushDevice.findMany({ where: { userId } });
    if (!devices.length) return;
    await Promise.allSettled([
      sendExpo(devices.filter((d) => d.kind === "EXPO"), payload).catch((e) => console.error("Expo push failed:", e.message)),
      sendWeb(devices.filter((d) => d.kind === "WEB"), payload),
    ]);
  } catch (err) {
    console.error("sendPush failed:", err.message);
  }
};
