import { prisma } from "../../config/prisma.js";

const NON_ADMIN = { role: { in: ["GUEST", "HOST"] } };

// Last 7 UTC days (oldest first)
const lastSevenDays = () => {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const from = new Date(today);
    from.setUTCDate(today.getUTCDate() - (6 - i));
    const to = new Date(from);
    to.setUTCDate(from.getUTCDate() + 1);
    return { date: from.toISOString().slice(0, 10), from, to };
  });
};

export const getAdminStats = async () => {
  const days = lastSevenDays();
  const [
    guests,
    hosts,
    activeAccounts,
    suspendedAccounts,
    propertiesByStatus,
    bookingsByStatus,
    signupCounts,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "GUEST" } }),
    prisma.user.count({ where: { role: "HOST" } }),
    prisma.user.count({ where: { ...NON_ADMIN, status: "ACTIVE" } }),
    prisma.user.count({ where: { ...NON_ADMIN, status: "SUSPENDED" } }),
    prisma.property.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.booking.groupBy({ by: ["status"], _count: { _all: true } }),
    Promise.all(
      days.map((d) =>
        prisma.user.count({
          where: { ...NON_ADMIN, createdAt: { gte: d.from, lt: d.to } },
        }),
      ),
    ),
  ]);

  const toMap = (rows) =>
    Object.fromEntries(rows.map((r) => [r.status, r._count._all]));
  const p = toMap(propertiesByStatus);
  const b = toMap(bookingsByStatus);
  const sum = (m) => Object.values(m).reduce((a, n) => a + n, 0);

  return {
    users: {
      guests,
      hosts,
      all: guests + hosts,
      active: activeAccounts,
      suspended: suspendedAccounts,
    },
    properties: {
      total: sum(p),
      pendingReview: p.PENDING_REVIEW ?? 0,
      published: p.PUBLISHED ?? 0,
    },
    bookings: {
      total: sum(b),
      pending: b.PENDING ?? 0,
      confirmed: b.CONFIRMED ?? 0,
    },
    signups: days.map((d, i) => ({ date: d.date, count: signupCounts[i] })),
  };
};
