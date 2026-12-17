// Controlled course transfer rules.
//
// A student never moves between courses on their own. They request; an
// administrator approves or rejects; only then does the active enrollment
// change. The previous enrollment is kept as transferred history, never
// deleted — that history is the student's transcript.

export type CourseTransferStatus = "requested" | "approved" | "rejected" | "cancelled";

export type TransferDecisionStatus = "enroll" | "already-active" | "transfer";

export interface TransferDecision {
  allowed: boolean;
  status: TransferDecisionStatus;
  message: string;
}

/**
 * Whether this request is an enrollment, a no-op, or a transfer request.
 *
 * It never authorizes anything by itself: it only decides WHICH door the
 * request should go through. The active course is compared by id, because ids
 * are stable while titles and codes are not.
 */
export function evaluateTransferRequest(
  activeCourseId: string | null | undefined,
  requestedCourseId: string,
): TransferDecision {
  if (!activeCourseId) {
    return {
      allowed: false,
      status: "enroll",
      message: "Choose a university course to enroll first.",
    };
  }
  if (activeCourseId === requestedCourseId) {
    return {
      allowed: false,
      status: "already-active",
      message: "This course is already active.",
    };
  }
  return {
    allowed: true,
    status: "transfer",
    message: "This course change requires administrator approval.",
  };
}

/** Only a pending request can be approved or rejected. */
export function canDecideTransfer(status: CourseTransferStatus | string | null | undefined): boolean {
  return status === "requested";
}

/** The enrollment state an approved transfer leaves behind. */
export const ENDED_ENROLLMENT_STATUS = "transferred";