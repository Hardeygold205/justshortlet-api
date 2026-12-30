import { z } from "zod";

export const listNotificationsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(20),
    unread: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => v === "true"),
  }),
});

export const notificationIdSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const registerDeviceSchema = z.object({
  body: z
    .object({
      kind: z.enum(["EXPO", "WEB"]),
      token: z.string().min(10).max(1000),
      keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }).optional(),
      platform: z.enum(["ios", "android", "web"]).optional(),
    })
    .refine((d) => d.kind !== "WEB" || !!d.keys, {
      path: ["keys"],
      message: "keys are required for web push subscriptions",
    }),
});

export const removeDeviceSchema = z.object({
  body: z.object({ token: z.string().min(10).max(1000) }),
});
