// Course enrollment rules — Phase 1 foundation.
//
// University is a course-specific environment. The single active enrollment
// is the only thing that makes "other courses are invisible and inaccessible"
// true, and it has to be a SERVER-SIDE fact. These helpers are pure so the
// lifecycle can be pinned before any route depends on them.

export type CourseEnrollmentStatus = "active" | "transferred" | "withdrawn";

export interface EnrollmentCourse {
  id: string;
  slug?: string | null;
}

export interface EnrollmentRecord {
  id: string;
  status: CourseEnrollmentStatus | string | null;
  course?: EnrollmentCourse | null;
}

/** Only `active` grants study access; a withdrawn/transferred row is history. */
export function isEnrollmentActive(enrollment: Pick<EnrollmentRecord, "status"> | null | undefined): boolean {
  return enrollment?.status === "active";
}

/**
 * The single active enrollment from a learner's rows.
 *
 * There should never be more than one (the DB enforces it), but if there is
 * the oldest active row wins so access does not depend on query ordering.
 */
export function activeEnrollment<T extends EnrollmentRecord>(rows: T[] | null | undefined): T | null {
  if (!rows || rows.length === 0) return null;
  const active = rows.filter(isEnrollmentActive);
  if (active.length === 0) return null;
  return active[0];
}

/** Is this enrollment the door to the requested course? */
export function isEnrolledInCourse(
  enrollment: EnrollmentRecord | null | undefined,
  courseSlugOrId: string,
): boolean {
  if (!isEnrollmentActive(enrollment) || !enrollment?.course) return false;
  const { id, slug } = enrollment.course;
  return id === courseSlugOrId || slug === courseSlugOrId;
}

/** The active enrollment's stable course key — id when present, slug otherwise. */
export function activeCourseKey(enrollment: EnrollmentRecord | null | undefined): string | null {
  if (!isEnrollmentActive(enrollment)) return null;
  return enrollment?.course?.id ?? enrollment?.course?.slug ?? null;
}