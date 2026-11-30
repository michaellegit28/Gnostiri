import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { createNotification, notifyEmail, isWithinQuietHours, type NotificationType } from "@/lib/notify";

export const dynamic = "force-dynamic";

// Daily study reminders (Vercel Cron — see vercel.json).
//
// Two honest nudges a study site owes its students:
//   - STREAK RISK — an active streak that goes cold today ends tomorrow;
//   - DUE REVIEW — concepts the SM-2 scheduler says are due today.
//
// Rules this endpoint must never break:
//   - CRON_SECRET gates it (Vercel sends the bearer token; a missing/mismatched
//     one is a 401, never a silent run). Unconfigured → refuse to run.
//   - Idempotent per day: each reminder type is created at most once per user
//     per day, so a Vercel retry never double-notifies.
//   - Respects the user's own quiet hours and their email opt-in; in-app
//     notifications always land, email only when both allow it.

const BUCKET = new Date().toISOString().slice(0, 10);

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  }
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dayStart = new Date(`${BUCKET}T00:00:00.000Z`);
  const dayEnd = new Date(`${BUCKET}T23:59:59.999Z`);
  const yesterdayStart = new Date(Date.now() - 86400000);
  const now = new Date();

  /** Once per user per type per day — the retry guard. */
  async function alreadySent(userId: string, type: string): Promise<boolean> {
    const existing = await prisma.notification.findFirst({
      where: { userId, type, createdAt: { gte: dayStart, lte: dayEnd } },
      select: { id: true },
    });
    return Boolean(existing);
  }

  /** In-app always; email only with opt-in and outside quiet hours. */
  async function deliver(
    userId: string,
    payload: { type: NotificationType; title: string; body: string; href: string; subject: string }
  ): Promise<boolean> {
    const [prefs, user] = await Promise.all([
      prisma.notificationPreference.findUnique({
        where: { userId },
        select: { emailOptIn: true, quietHours: true, mutedTypes: true },
      }),
      prisma.user.findUnique({ where: { id: userId }, select: { email: true } }),
    ]);
    if (prefs?.mutedTypes?.includes(payload.type)) return false;

    await createNotification(userId, {
      type: payload.type,
      title: payload.title,
      body: payload.body,
      href: payload.href,
    });

    if (prefs?.emailOptIn && user?.email && !isWithinQuietHours(prefs.quietHours, now)) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://gnostiri.vercel.app";
      await notifyEmail({
        to: user.email,
        subject: payload.subject,
        html: `<p>${payload.body}</p><p><a href="${appUrl}${payload.href}">Open Gnostiri</a></p>`,
      });
      return true;
    }
    return false;
  }

  let streakReminders = 0;
  let reviewReminders = 0;
  let emails = 0;
  let failures = 0;

  try {
    // ── Streak risk: active yesterday, not yet today ──
    const atRisk = await prisma.profile.findMany({
      where: {
        streak: { gt: 0 },
        lastActive: { gte: yesterdayStart, lt: now },
      },
      select: { userId: true, streak: true },
      take: 500,
    });

    for (const row of atRisk) {
      if (await alreadySent(row.userId, "streak_risk")) continue;
      try {
        const emailed = await deliver(row.userId, {
          type: "streak_risk",
          title: `Your ${row.streak}-day streak ends today`,
          body: "One session keeps it alive — a single review is enough.",
          href: "/progress",
          subject: `Your ${row.streak}-day study streak ends today`,
        });
        streakReminders += 1;
        if (emailed) emails += 1;
      } catch {
        failures += 1;
      }
    }

    // ── Due reviews (SM-2, the University revision queue) ──
    const due = await prisma.conceptMastery.groupBy({
      by: ["userId"],
      where: { nextReviewDue: { lte: now } },
      _count: { _all: true },
      orderBy: { userId: "asc" },
      take: 500,
    });

    for (const row of due) {
      if (await alreadySent(row.userId, "review_due")) continue;
      const n = row._count._all;
      try {
        const emailed = await deliver(row.userId, {
          type: "review_due",
          title: `${n} concept${n === 1 ? "" : "s"} due for review`,
          body: "The scheduler kept them just in time — start with the most overdue.",
          href: "/university/revision",
          subject: `${n} concept${n === 1 ? "" : "s"} due for review today`,
        });
        reviewReminders += 1;
        if (emailed) emails += 1;
      } catch {
        failures += 1;
      }
    }

    return NextResponse.json({ ok: true, date: BUCKET, streakReminders, reviewReminders, emails, failures });
  } catch (error) {
    console.error("study-reminders cron failed:", error);
    return NextResponse.json({ error: "Could not run the reminder sweep" }, { status: 500 });
  }
}