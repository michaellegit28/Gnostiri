import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-auth";
import { resolveActiveCourseEnrollment } from "@/lib/university-course-access";

/**
 * University read access.
 *
 * Phase 0 stopped anonymous reads. Phase 1 makes the lane course-specific:
 * a learner has exactly one ACTIVE enrollment, and a course route must check
 * that enrollment AGAINST the requested course, not merely that one exists.
 * Other courses are not a hidden tab; they are not reachable.
 */

const CHOOSE_ROUTE = "/university/choose";

function destination(path: string) {
  return `/login?next=${encodeURIComponent(path)}`;
}

/** Resolve the caller's active enrollment. */
async function activeEnrollmentFor(userId: string) {
  return resolveActiveCourseEnrollment(userId);
}

/** University pages that need a learner with an active course. */
export async function requireUniversityReader(nextPath: string) {
  const user = await getCurrentUser();
  if (!user) redirect(destination(nextPath));

  const enrollment = await activeEnrollmentFor(user.id);
  if (!enrollment?.course) redirect(`${CHOOSE_ROUTE}?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/**
 * University pages for ONE course. Redirects to the learner's own course when
 * they ask for another one, so a wrong course URL cannot leak content even to
 * a subscriber.
 */
export async function requireUniversityCourse(requestedCourseSlug: string, nextPath: string) {
  const user = await getCurrentUser();
  if (!user) redirect(destination(nextPath));

  const enrollment = await activeEnrollmentFor(user.id);
  if (!enrollment?.course) redirect(`${CHOOSE_ROUTE}?next=${encodeURIComponent(nextPath)}`);
  if (enrollment.course.slug !== requestedCourseSlug) {
    redirect(`/university/${enrollment.course.slug}`);
  }

  return { user, enrollment };
}