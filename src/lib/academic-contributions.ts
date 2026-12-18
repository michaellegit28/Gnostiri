// Academic Contributions — pure governance rules (directive §5).
//
// Students PROPOSE; humans DECIDE; Gnostiri PUBLISHES. These rules are pure so
// the whole workflow can be pinned before any route depends on them:
//
//   AI generates → AI analyses → AI validates → human administrator
//   approves/rejects → Gnostiri publishes.
//
// Nothing here writes to the database, trusts a client payload's identity or
// status fields, or exposes another student's submission. AI assistance is a
// later, provider-dependent layer: it may analyse and flag, never decide or
// publish.

export const CONTRIBUTION_KINDS = [
  "course-proposal",
  "subject-proposal",
  "module-proposal",
  "topic-proposal",
  "study-material",
  "correction",
] as const;

export type ContributionKind = (typeof CONTRIBUTION_KINDS)[number];

export const CONTRIBUTION_KIND_LABELS: Record<ContributionKind, string> = {
  "course-proposal": "New course proposal",
  "subject-proposal": "New subject proposal",
  "module-proposal": "New module proposal",
  "topic-proposal": "New topic proposal",
  "study-material": "Study material",
  correction: "Content correction",
};

export type ContributionStatus = "submitted" | "under-review" | "approved" | "rejected";

export const CONTRIBUTION_TRANSITIONS: Record<ContributionStatus, readonly ContributionStatus[]> = {
  submitted: ["under-review", "approved", "rejected"],
  "under-review": ["approved", "rejected", "submitted"],
  // Decisions are terminal. Publishing approved content is a separate,
  // explicit owner action — never an automatic status change.
  approved: [],
  rejected: [],
};

export function isContributionStatus(value: unknown): value is ContributionStatus {
  return typeof value === "string" && value in CONTRIBUTION_TRANSITIONS;
}

export function isContributionKind(value: unknown): value is ContributionKind {
  return typeof value === "string" && (CONTRIBUTION_KINDS as readonly string[]).includes(value);
}

/** May the workflow move from `from` to `to`? */
export function canTransitionContribution(
  from: ContributionStatus | string | null | undefined,
  to: ContributionStatus | string,
): boolean {
  if (!isContributionStatus(from) || !isContributionStatus(to)) return false;
  return CONTRIBUTION_TRANSITIONS[from].includes(to);
}

/** Only work waiting for a human may be decided — never a decided row. */
export function canDecideContribution(status: ContributionStatus | string | null | undefined): boolean {
  return status === "submitted" || status === "under-review";
}

export interface ContributionVisibilityActor {
  id: string | null | undefined;
  isAdmin: boolean;
}

/**
 * Submissions are PRIVATE to administration until decided. A student sees
 * only their own proposals; other learners never see them at all.
 */
export function isContributionVisibleTo(
  contribution: { proposedById: string | null | undefined } | null | undefined,
  actor: ContributionVisibilityActor,
): boolean {
  if (!contribution || !actor) return false;
  if (actor.isAdmin) return true;
  return Boolean(actor.id) && contribution.proposedById === actor.id;
}

export interface ContributionDraftInput {
  title?: unknown;
  justification?: unknown;
  body?: unknown;
  targetRef?: unknown;
  currentExcerpt?: unknown;
  proposedCorrection?: unknown;
  payload?: unknown;
  // Hostile-client fields: recognised only so they can be stripped.
  status?: unknown;
  reviewedByEmail?: unknown;
  proposedByEmail?: unknown;
  proposedById?: unknown;
  reviewedById?: unknown;
  decidedAt?: unknown;
}

export interface ValidatedContributionDraft {
  title: string;
  justification: string | null;
  body: string | null;
  targetRef: string | null;
  currentExcerpt: string | null;
  proposedCorrection: string | null;
  payload: Record<string, unknown>;
}

const TITLE_MAX = 200;
const JUSTIFICATION_MAX = 2000;
const BODY_MAX = 20000;
const EXCERPT_MAX = 2000;
const CORRECTION_MAX = 2000;

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

/** Governance copy is never silently truncated — an overlong field is rejected. */
function checkLength(errors: string[], label: string, value: string | null, max: number): void {
  if (value !== null && value.length > max) {
    errors.push(`${label} must be at most ${max} characters`);
  }
}

/**
 * Validate a draft per kind. Client-controlled identity/status fields are
 * stripped (never stored, never echoed), so a crafted payload cannot approve
 * itself or impersonate an administrator.
 */
export function validateContributionDraft(
  kind: ContributionKind,
  input: ContributionDraftInput,
): { ok: true; value: ValidatedContributionDraft } | { ok: false; errors: string[] } {
  const errors: string[] = [];

  const title = cleanText(input.title);
  const justification = cleanText(input.justification);
  const body = cleanText(input.body);
  const targetRef = cleanText(input.targetRef);
  const currentExcerpt = cleanText(input.currentExcerpt);
  const proposedCorrection = cleanText(input.proposedCorrection);

  checkLength(errors, "title", title, TITLE_MAX);
  checkLength(errors, "justification", justification, JUSTIFICATION_MAX);
  checkLength(errors, "body", body, BODY_MAX);
  checkLength(errors, "targetRef", targetRef, 500);
  checkLength(errors, "currentExcerpt", currentExcerpt, EXCERPT_MAX);
  checkLength(errors, "proposedCorrection", proposedCorrection, CORRECTION_MAX);

  // Structural proposals need a title an admin can catalogue.
  if (kind === "course-proposal" || kind === "subject-proposal" || kind === "module-proposal" || kind === "topic-proposal") {
    if (!title) errors.push("title is required");
    if (!justification) errors.push("justification is required — say why this belongs in the catalogue");
  }

  // Study material must carry real content or an explicit source reference.
  if (kind === "study-material") {
    if (!title) errors.push("title is required");
    if (!body && !targetRef) errors.push("body or targetRef is required — attach the material or where it lives");
  }

  // A correction without the proposed correction is noise, not governance.
  if (kind === "correction") {
    if (!targetRef) errors.push("targetRef is required — which lesson, question or item is this about?");
    if (!proposedCorrection) errors.push("proposedCorrection is required — what should the text say instead?");
  }

  if (input.payload !== undefined && input.payload !== null && typeof input.payload !== "object") {
    errors.push("payload must be an object");
  }

  if (errors.length > 0) return { ok: false, errors };

  const payload =
    input.payload && typeof input.payload === "object" && !Array.isArray(input.payload)
      ? (input.payload as Record<string, unknown>)
      : {};

  return {
    ok: true,
    value: {
      title: title ?? "",
      justification,
      body,
      targetRef,
      currentExcerpt,
      proposedCorrection,
      // Identity and workflow fields are server-owned. A payload key of the
      // same name from the client is still stripped here.
      payload: stripServerOwnedKeys(payload),
    },
  };
}

function stripServerOwnedKeys(payload: Record<string, unknown>): Record<string, unknown> {
  const SERVER_OWNED = new Set([
    "status",
    "reviewedById",
    "reviewedByEmail",
    "proposedById",
    "proposedByEmail",
    "decidedAt",
    "decidedById",
  ]);
  return Object.fromEntries(Object.entries(payload).filter(([key]) => !SERVER_OWNED.has(key)));
}

export interface ContributionSubmissionRecord {
  kind: ContributionKind;
  title: string;
  justification: string | null;
  body: string | null;
  targetRef: string | null;
  currentExcerpt: string | null;
  proposedCorrection: string | null;
  payload: Record<string, unknown>;
  status: ContributionStatus;
  proposedById: string;
  proposedByEmail: string | null;
}

export type ContributionSubmissionDecision =
  | { allowed: true; record: ContributionSubmissionRecord }
  | { allowed: false; reason: string; record: null };

/**
 * Whether this caller may submit this draft, and exactly what the server will
 * store. Identity comes from the resolved session — never from the body.
 */
export function evaluateContributionSubmission(args: {
  user: { id: string; email?: string | null } | null | undefined;
  kind: ContributionKind;
  draft: ContributionDraftInput;
}): ContributionSubmissionDecision {
  if (!args.user?.id) {
    return { allowed: false, reason: "Sign in to contribute.", record: null };
  }

  const verdict = validateContributionDraft(args.kind, args.draft);
  if (!verdict.ok) {
    return { allowed: false, reason: verdict.errors.join("; "), record: null };
  }

  return {
    allowed: true,
    record: {
      kind: args.kind,
      title: verdict.value.title,
      justification: verdict.value.justification,
      body: verdict.value.body,
      targetRef: verdict.value.targetRef,
      currentExcerpt: verdict.value.currentExcerpt,
      proposedCorrection: verdict.value.proposedCorrection,
      payload: verdict.value.payload,
      // Everything starts private, waiting for a human decision.
      status: "submitted",
      proposedById: args.user.id,
      proposedByEmail: args.user.email ?? null,
    },
  };
}
