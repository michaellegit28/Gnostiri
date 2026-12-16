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

export type CourseAccessDecisionStatus = "allowed" | "not-enrolled" | "wrong-course";

export interface CourseAccessDecision {
  allowed: boolean;
  status: CourseAccessDecisionStatus;
  message: string;
}

/**
 * Whether the requested course may be read by the learner whose active course
 * this is. Premium alone is not enough: the active course IS the permission.
 */
export function evaluateCourseAccess(
  activeCourseId: string | null | undefined,
  requestedCourseId: string,
): CourseAccessDecision {
  if (!activeCourseId) {
    return {
      allowed: false,
      status: "not-enrolled",
      message: "Choose a university course to continue.",
    };
  }
  if (activeCourseId !== requestedCourseId) {
    return {
      allowed: false,
      status: "wrong-course",
      message: "This course is not the learner's active course.",
    };
  }
  return { allowed: true, status: "allowed", message: "Course access allowed." };
}

export type EnrollmentDecisionStatus = "enroll" | "already-enrolled" | "conflict" | "payment-required";

export interface EnrollmentDecision {
  allowed: boolean;
  status: EnrollmentDecisionStatus;
  message: string;
}

/**
 * Whether this learner may be enrolled in the requested course.
 *
 * The rules are: an active course is idempotent for itself; a second
 * different course is REFUSED until a controlled transfer workflow exists;
 * university access is required; otherwise enrollment may proceed.
 */
export function evaluateEnrollmentRequest(
  activeCourse: EnrollmentCourse | null | undefined,
  requestedCourseSlugOrId: string,
  hasUniversityAccess: boolean,
): EnrollmentDecision {
  const asActive = activeCourse
    ? ({ id: "active", status: "active", course: activeCourse } satisfies EnrollmentRecord)
    : null;

  if (isEnrolledInCourse(asActive, requestedCourseSlugOrId)) {
    return {
      allowed: true,
      status: "already-enrolled",
      message: "This course is already active for this learner.",
    };
  }

  if (activeCourse) {
    return {
      allowed: false,
      status: "conflict",
      message: "A controlled course transfer is required before switching courses.",
    };
  }

  if (!hasUniversityAccess) {
    return {
      allowed: false,
      status: "payment-required",
      message: "University course access is required to enroll.",
    };
  }

  return { allowed: true, status: "enroll", message: "This learner may enroll in this course." };
}