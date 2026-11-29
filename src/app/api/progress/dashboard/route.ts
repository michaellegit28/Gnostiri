import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getWeakTopics, getStrongTopics } from "@/lib/progress";
import { AppDomain } from "@prisma/client";
import { getCurrentUser } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const domainParam = searchParams.get("domain");
    const targetDomain: AppDomain | undefined = ["highschool", "university", "extras"].includes(domainParam || "") ? domainParam as AppDomain : undefined;
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    if (!targetDomain) return NextResponse.json({ error: "Invalid domain" }, { status: 404 });
    const weakTopics = await getWeakTopics(user.id, targetDomain);
    const strongTopics = await getStrongTopics(user.id, targetDomain);

    const recentAttemptsData = await prisma.quizAttempt.findMany({
      where: {
        userId: user.id,
        domain: targetDomain,
        maxScore: { gt: 0 },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 10,
      include: {
        topic: true,
      },
    });

    const recentAttempts = recentAttemptsData.map((attempt) => ({
      id: attempt.id,
      topicId: attempt.topicId,
      topicTitle: attempt.topic?.title || attempt.topicId,
      score: attempt.score,
      maxScore: attempt.maxScore,
      accuracy: attempt.maxScore > 0 ? Math.round((attempt.score / attempt.maxScore) * 100) : 0,
      durationSeconds: attempt.durationSeconds,
      createdAt: attempt.createdAt,
    }));

    // Chart data: the last 7 days of scored practice (minutes per day) and the
    // accuracy of the last 10 sessions, oldest → newest, for the trend line.
    const windowStart = new Date();
    windowStart.setUTCHours(0, 0, 0, 0);
    windowStart.setUTCDate(windowStart.getUTCDate() - 6);
    const windowAttempts = await prisma.quizAttempt.findMany({
      where: {
        userId: user.id,
        domain: targetDomain,
        maxScore: { gt: 0 },
        createdAt: { gte: windowStart },
      },
      select: { createdAt: true, durationSeconds: true, score: true, maxScore: true },
      orderBy: { createdAt: "asc" },
    });
    const dailyMinutes = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(windowStart);
      date.setUTCDate(date.getUTCDate() + index);
      const key = date.toISOString().slice(0, 10);
      const minutes = windowAttempts
        .filter((attempt) => attempt.createdAt.toISOString().slice(0, 10) === key)
        .reduce((sum, attempt) => sum + Math.round(attempt.durationSeconds / 60), 0);
      return { date: key, minutes };
    });
    const accuracyTrend = windowAttempts
      .slice(-10)
      .map((attempt) => ({ date: attempt.createdAt.toISOString().slice(0, 10), accuracy: attempt.maxScore > 0 ? Math.round((attempt.score / attempt.maxScore) * 100) : 0 }));

    const [profile, plan, scored] = await Promise.all([
      prisma.profile.findUnique({ where: { userId: user.id } }),
      prisma.studyPlan.findFirst({ where: { userId: user.id, domain: targetDomain, isActive: true }, orderBy: { updatedAt: "desc" } }),
      // Lane-scoped headline stats for the dashboard rings: accuracy and
      // minutes, the same shape the hub's stat row computes server-side.
      (async () => {
        const attempts = await prisma.quizAttempt.aggregate({
          where: { userId: user.id, domain: targetDomain, maxScore: { gt: 0 } },
          _sum: { score: true, maxScore: true, durationSeconds: true },
          _count: { _all: true },
        });
        // Course sessions and desk tasks are University-only surfaces, so a
        // High School snapshot carries quiz rows only.
        const sessions = targetDomain === "highschool"
          ? { _sum: { score: 0, maxScore: 0 }, _count: { _all: 0 } }
          : await prisma.assessmentSession.aggregate({
              where: { userId: user.id },
              _sum: { score: true, maxScore: true },
              _count: { _all: true },
            });
        const tasks = targetDomain === "highschool"
          ? { _sum: { minutes: 0 }, _count: { _all: 0 } }
          : await prisma.studyTask.aggregate({
              where: { userId: user.id, status: "done" },
              _sum: { minutes: true },
              _count: { _all: true },
            });
        const rows = attempts._count._all + sessions._count._all;
        const got = (attempts._sum.score ?? 0) + (sessions._sum.score ?? 0);
        const outOf = (attempts._sum.maxScore ?? 0) + (sessions._sum.maxScore ?? 0);
        const minuteRows = attempts._count._all + tasks._count._all;
        return {
          accuracy: rows > 0 && outOf > 0 ? Math.round((got / outOf) * 100) : null,
          minutes: minuteRows > 0 ? Math.round((attempts._sum.durationSeconds ?? 0) / 60) + (tasks._sum.minutes ?? 0) : null,
        };
      })(),
    ]);
    const lastActiveDay = profile?.lastActive.toISOString().slice(0, 10);
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const streak = lastActiveDay === today || lastActiveDay === yesterday ? profile?.streak || 0 : 0;

    return NextResponse.json(
      {
        weakTopics,
        strongTopics,
        recentAttempts,
        dailyMinutes,
        accuracyTrend,
        streak,
        accuracy: scored.accuracy,
        minutes: scored.minutes,
        studyPlan: plan ? { id: plan.id, examDate: plan.examDate, items: plan.items, generatedBy: plan.generatedBy } : null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching progress dashboard:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
