import prisma from "@/lib/db";
import {
  evaluateCourseAccess,
  type CourseAccessDecision,
  type EnrollmentRecord,
} from "@/lib/university-enrollment";

/**
 * University course access — the DB-backed resolver.
 *
 * Phase 0 stopped anonymous reads. Phase 1's job is to make the lane
 * course-specific: a learner gets ONE active course, and every university
 * read path must derive the permitted course from this resolver rather than
 * trusting a path param. Routes are wired to it in the enforcement tranche,
 * once CourseEnrollment rows exist; this file is the seam they will call.
 */

export async function resolveActiveCourseEnrollment(userId: string) {
  if (!userId) return null;
  return prisma.courseEnrollment.findFirst({
    where: {
      userId,
      status: "active",
      course: { is: { domain: "university", isPublished: true } },
    },
    orderBy: { startedAt: "asc" },
    include: {
      course: {
        select: {
          id: true,
          slug: true,
          title: true,
          code: true,
          domain: true,
          isPublished: true,
        },
      },
    },
  });
}

/**
 * The active course itself, or null. Never falls back to a published course:
 * "no active enrollment" is a decision, not a reason to open the catalogue.
 */
export async function resolveActiveCourse(userId: string) {
  const enrollment = (await resolveActiveCourseEnrollment(userId)) as EnrollmentRecord | null;
  if (!enrollment || !enrollment.course) return null;
  return enrollment.course;
}

type ActiveEnrollment = NonNullable<Awaited<ReturnType<typeof resolveActiveCourseEnrollment>>>;

export interface UniversityCourseAccessResult extends CourseAccessDecision {
  enrollment: ActiveEnrollment | null;
}

/**
 * One reusable seam for every university API route: resolve the caller's active
 * enrollment, then compare it to the requested course id.
 */
export async function universityCourseAccess(
  userId: string,
  requestedCourseId: string,
): Promise<UniversityCourseAccessResult> {
  const enrollment = await resolveActiveCourseEnrollment(userId);
  const decision = evaluateCourseAccess(enrollment?.course?.id ?? null, requestedCourseId);
  return { ...decision, enrollment };
}