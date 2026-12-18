// Content apply — the PUBLISH step for approved corrections (directive §5).
//
// "AI generates → AI analyses → AI validates → human administrator
// approves/rejects → Gnostiri publishes." Approval is a human decision; this
// library plans the publish so it lands through the append-only revision
// system: the pre-change row is snapshotted, the change is recorded as a NEW
// revision, and the existing revert routes can reverse it. Nothing here trusts
// the client for WHAT to write — the published text is always the approved
// contribution's own proposedCorrection.

import { nextRevisionVersion } from "./content-versioning.ts";

/** Text fields a correction may be published onto, per target type. */
export const PUBLISHABLE_FIELDS = {
  question: ["questionText", "explanation"],
} as const;

export type PublishableTargetType = keyof typeof PUBLISHABLE_FIELDS;
export type PublishableField<T extends PublishableTargetType> = (typeof PUBLISHABLE_FIELDS)[T][number];

export interface ProposalForPublication {
  id: string;
  kind: string;
  status: string;
  title: string;
  targetRef: string | null;
  proposedCorrection: string | null;
  publishedAt: Date | null;
}

export interface PublicationPlan {
  targetType: PublishableTargetType;
  targetId: string;
  field: string;
  value: string;
  revisionReason: string;
}

export type PublicationDecision =
  | { ok: true; plan: PublicationPlan }
  | { ok: false; code: "wrong-kind" | "not-approved" | "already-published" | "bad-target" | "bad-field" | "no-value"; reason: string };

/**
 * The target reference must name its type explicitly — `question:<id>`. Free
 * text a student typed cannot be published to; the administrator corrects the
 * reference on the publish form if the proposal's own ref is unparseable.
 */
export function parsePublishTargetRef(ref: string | null | undefined): { type: PublishableTargetType; id: string } | null {
  if (typeof ref !== "string") return null;
  const match = /^question:([A-Za-z0-9_-]{6,64})$/.exec(ref.trim());
  if (!match) return null;
  return { type: "question", id: match[1] };
}

function capReason(text: string): string {
  const trimmed = text.trim();
  return trimmed.length > 500 ? `${trimmed.slice(0, 497)}...` : trimmed;
}

/**
 * Decide whether an approved correction may be published, and exactly what the
 * publish will write. Pure: no database, no session, no client trust.
 */
export function planProposalPublication(args: {
  contribution: ProposalForPublication;
  targetRef?: string | null;
  field?: string | null;
}): PublicationDecision {
  const { contribution } = args;

  if (contribution.kind !== "correction") {
    return {
      ok: false,
      code: "wrong-kind",
      reason: "Only corrections publish through this path today; other kinds are published per-type by the owner.",
    };
  }
  if (contribution.status !== "approved") {
    return { ok: false, code: "not-approved", reason: "Only an approved contribution can be published." };
  }
  if (contribution.publishedAt) {
    return { ok: false, code: "already-published", reason: "This contribution has already been published." };
  }

  const target = parsePublishTargetRef(args.targetRef ?? contribution.targetRef);
  if (!target) {
    return {
      ok: false,
      code: "bad-target",
      reason: "targetRef must name the target explicitly as question:<id> — edit it on the publish form.",
    };
  }

  const fields = PUBLISHABLE_FIELDS[target.type];
  const field = args.field ?? null;
  if (!field || !(fields as readonly string[]).includes(field)) {
    return {
      ok: false,
      code: "bad-field",
      reason: `field must be one of: ${fields.join(", ")}`,
    };
  }

  // The published text is ALWAYS the approved proposal's own correction —
  // never a client-supplied replacement.
  const value = (contribution.proposedCorrection ?? "").trim();
  if (!value) {
    return { ok: false, code: "no-value", reason: "The contribution carries no proposed correction text." };
  }

  return {
    ok: true,
    plan: {
      targetType: target.type,
      targetId: target.id,
      field,
      value,
      revisionReason: capReason(
        `Published approved contribution ${contribution.id}: ${contribution.title}`,
      ),
    },
  };
}

/** The next revision version for a target, from its existing versions. */
export { nextRevisionVersion };
