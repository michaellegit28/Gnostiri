import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { hasPremiumAccess } from "@/lib/entitlements";
import { resolveActiveCourseEnrollment } from "@/lib/university-course-access";
import { evaluateEnrollmentRequest } from "@/lib/university-enrollment";

export const dynamic = "force-dynamic";

// POST /api/university/enroll — enroll the caller in ONE university course.
//
// The client may name a course, never decide whether it is allowed: the
// caller, the university entitlement and the learner's ACTIVE enrollment are
// resolved server-side first, then the requested course is re-resolved as a
// published university row before any enrollment row is written. A second
// different course is refused until a controlled transfer workflow exists.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as {
    courseSlug?: unknown;
    courseId?: unknown;
  } | null;

  const courseSlug = typeof body?.courseSlug === "string" ? body.courseSlug.trim() : "";
  const courseId = typeof body?.courseId === "string" ? body.courseId.trim() : "";
  const requestedCourse = courseSlug || courseId;
  if (!requestedCourse) {
    return NextResponse.json({ error: "courseSlug or courseId is required" }, { status: 400 });
  }

  const universityAccess = await hasPremiumAccess({ id: user.id, email: user.email }, "university");
  const active = await resolveActiveCourseEnrollment(user.id);
  const decision = evaluateEnrollmentRequest(active?.course ?? null, requestedCourse, universityAccess);

  if (decision.status === "already-enrolled") {
    return NextResponse.json({ ok: true, enrolled: true, status: decision.status, course: active?.course ?? null });
  }
  if (decision.status === "conflict") {
    return NextResponse.json({ error: decision.message }, { status: 409 });
  }
  if (decision.status === "payment-required") {
    return NextResponse.json({ error: decision.message }, { status: 403 });
  }

  const course = await prisma.course.findFirst({
    where: {
      domain: "university",
      isPublished: true,
      OR: [{ slug: requestedCourse }, { id: requestedCourse }],
    },
    select: { id: true, slug: true, title: true },
  });
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  try {
    const enrollment = await prisma.courseEnrollment.create({
      data: {
        userId: user.id,
        status: "active",
        courseId: course.id,
      },
      select: {
        id: true,
        status: true,
        startedAt: true,
        course: { select: { id: true, slug: true, title: true } },
      },
    });

    return NextResponse.json({ ok: true, enrolled: true, status: "enroll", enrollment });
  } catch {
    // A concurrent request can win the one-active-enrollment index. Re-read and
    // report the winner rather than leaving a 500 that teaches the caller
    // nothing.
    const current = await resolveActiveCourseEnrollment(user.id);
    const retry = evaluateEnrollmentRequest(current?.course ?? null, requestedCourse, universityAccess);
    if (retry.status === "already-enrolled") {
      return NextResponse.json({ ok: true, enrolled: true, status: retry.status, course: current?.course ?? null });
    }
    return NextResponse.json({ error: "You already have an active course" }, { status: 409 });
  }
}