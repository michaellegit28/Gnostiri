import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { resolveActiveCourseEnrollment, universityCourseAccess } from "@/lib/university-course-access";
import { hasPremiumAccess } from "@/lib/entitlements";
import { recordConceptReview, qualityFromResult, type ReviewOutcome } from "@/lib/spaced-repetition";
import { recordLearningActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

/**
 * POST /api/mastery/review
 * { conceptId, correct, confidence?: 'low'|'medium'|'high', examCondition?: boolean }
 *
 * Advances one concept's SM-2 state and returns the new mastery snapshot. The
 * concept must belong to the learner's ACTIVE university course, and the route
 * checks university access before writing mastery state.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const conceptId = typeof body.conceptId === "string" ? body.conceptId : null;
  if (!conceptId) return NextResponse.json({ error: "conceptId required" }, { status: 400 });

  const correct = body.correct === true;
  const confidence = ["low", "medium", "high"].includes(body.confidence) ? body.confidence : undefined;
  const examCondition = body.examCondition === true;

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

  const review: ReviewOutcome = {
    quality: qualityFromResult(correct, confidence),
    correct,
    examCondition,
  };

  const snapshot = await recordConceptReview(user.id, concept.id, review);
  await recordLearningActivity(user.id);
  return NextResponse.json({ conceptId: concept.id, mastery: snapshot });
}