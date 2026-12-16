import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { resolveActiveCourseEnrollment } from "@/lib/university-course-access";
import { universityCourseAccess } from "@/lib/university-course-access";
import { hasPremiumAccess } from "@/lib/entitlements";
import { ensureMastery } from "@/lib/spaced-repetition";

export const dynamic = "force-dynamic";

/**
 * POST /api/mastery/subscribe
 * { conceptId }
 *
 * Seeds a concept into the student's spaced-repetition queue so the scheduler
 * starts tracking its forgetting curve. This is the study-loop handoff: a
 * student finishing/sitting a lesson adds its concept to revision, so mastery
 * begins the moment they touch it. Idempotent — re-subscribing a concept is a
 * no-op (ensureMastery upserts on update: {}).
 *
 * The concept must belong to the learner's ACTIVE course. An arbitrary concept
 * id from a public concept page used to be enough; now a free account cannot
 * push premium university concepts into its revision queue.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const conceptId = typeof body.conceptId === "string" ? body.conceptId : null;
  if (!conceptId) return NextResponse.json({ error: "conceptId required" }, { status: 400 });

  const enrollment = await resolveActiveCourseEnrollment(user.id);
  if (!enrollment?.course) {
    return NextResponse.json({ error: "Choose a university course to continue." }, { status: 403 });
  }

  const courseAccess = await universityCourseAccess(user.id, enrollment.course.id);
  if (!courseAccess.allowed) {
    const status = courseAccess.status === "not-enrolled" ? 403 : 404;
    return NextResponse.json({ error: courseAccess.message }, { status });
  }

  if (!(await hasPremiumAccess({ id: user.id, email: user.email }, "university"))) {
    return NextResponse.json({ error: "Premium subscription required" }, { status: 403 });
  }

  const concept = await prisma.conceptNode.findFirst({
    where: {
      id: conceptId,
      course: {
        is: {
          id: enrollment.course.id,
          domain: "university",
          isPublished: true,
        },
      },
    },
    select: { id: true, title: true },
  });
  if (!concept) return NextResponse.json({ error: "Concept not found" }, { status: 404 });

  await ensureMastery(user.id, concept.id);

  return NextResponse.json({ conceptId: concept.id, title: concept.title, subscribed: true });
}