import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { hasPremiumAccess } from "@/lib/entitlements";
import { universityCourseAccess } from "@/lib/university-course-access";
import { recordLearningActivity } from "@/lib/activity";

async function access(courseId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };

  // A lesson may only be completed inside the learner's active course. The
  // previous "lesson 1 is free preview for any course" path is gone: it let
  // any account mint progress across the whole catalogue.
  const courseAccess = await universityCourseAccess(user.id, courseId);
  if (!courseAccess.allowed) {
    const status = courseAccess.status === "not-enrolled" ? 403 : 404;
    return { error: NextResponse.json({ error: courseAccess.message }, { status }) };
  }

  if (!(await hasPremiumAccess({ id: user.id, email: user.email }, "university"))) {
    return { error: NextResponse.json({ error: "Premium subscription required" }, { status: 403 }) };
  }

  const course = await prisma.course.findFirst({
    where: { id: courseId, domain: "university" },
    include: { lessons: { orderBy: { orderIndex: "asc" } } },
  });
  if (!course) return { error: NextResponse.json({ error: "Course not found" }, { status: 404 }) };

  return { user, course };
}

export async function POST(req: NextRequest, { params }: { params: { courseId: string } }) {
  const result = await access(params.courseId);
  if ("error" in result) return result.error;
  const { user, course } = result;

  const { lessonId } = await req.json();
  if (!course.lessons.some((lesson) => lesson.id === lessonId)) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  const progressId = `course-${user.id}-${lessonId}`;
  await prisma.progress.upsert({
    where: { id: progressId },
    update: { status: "completed", lastStudied: new Date(), accuracy: 1 },
    create: { id: progressId, userId: user.id, domain: "university", entityType: "courseLesson", entityId: lessonId, status: "completed", accuracy: 1 },
  });

  const completed = await prisma.progress.count({
    where: { userId: user.id, domain: "university", entityType: "courseLesson", entityId: { in: course.lessons.map((lesson) => lesson.id) }, status: "completed" },
  });
  const quizAttempt = await prisma.courseQuizAttempt.findFirst({ where: { userId: user.id, courseId: course.id, domain: "university" } });
  const certificate =
    completed === course.lessons.length && quizAttempt
      ? await prisma.certificate.upsert({
          where: { userId_courseId: { userId: user.id, courseId: course.id } },
          update: {},
          create: { userId: user.id, courseId: course.id, domain: "university" },
        })
      : null;

  await recordLearningActivity(user.id);
  return NextResponse.json({ completed, total: course.lessons.length, certificate });
}