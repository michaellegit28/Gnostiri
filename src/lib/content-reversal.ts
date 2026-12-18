// Shared content reversal plan — pure rules used by every revert route.
//
// Question and lesson reversal must not each re-implement the rules. The plan
// decides baseline-first-recording, missing version, invalid snapshot,
// latest-version refusal, and the exact fields of the NEW revision.

import { buildReversalRevision, type ContentRevisionInput } from "./content-versioning.ts";

export interface ReversalRecord {
  targetType: string;
  targetId: string;
  version: number;
  snapshot: unknown;
}

export type ContentReversalPlan =
  | { status: "not-found" }
  | { status: "baseline"; baseline: { version: 1; snapshot: unknown } }
  | { status: "missing-source"; version: number }
  | { status: "latest-requested"; latestVersion: number }
  | { status: "invalid-source"; version: number }
  | { status: "ok"; reversal: ContentRevisionInput };

export interface ContentReversalInput {
  targetType: string;
  targetId: string;
  currentSnapshot: unknown;
  revisions: ReversalRecord[];
  requestedVersion: number;
  reason: string | null;
  validate?: (snapshot: unknown) => boolean;
}

function highestVersion(revisions: readonly ReversalRecord[]): number {
  return revisions.reduce((max, revision) => Math.max(max, revision.version), 0);
}

export function planContentReversal({
  targetType,
  targetId,
  currentSnapshot,
  revisions,
  requestedVersion,
  reason,
  validate,
}: ContentReversalInput): ContentReversalPlan {
  if (currentSnapshot === null || currentSnapshot === undefined) {
    return { status: "not-found" };
  }

  // First reversal still needs a baseline to reverse FROM: version 1 is the
  // current row, recorded by the same administrator.
  if (revisions.length === 0) {
    return { status: "baseline", baseline: { version: 1, snapshot: currentSnapshot } };
  }

  const source = revisions.find((revision) => revision.version === requestedVersion);
  if (!source) return { status: "missing-source", version: requestedVersion };

  const latestVersion = highestVersion(revisions);
  if (source.version >= latestVersion) return { status: "latest-requested", latestVersion };

  if (validate && !validate(source.snapshot)) {
    return { status: "invalid-source", version: source.version };
  }

  const latestRecord: ReversalRecord = {
    targetType,
    targetId,
    version: latestVersion,
    snapshot: currentSnapshot,
  };

  const reversal = buildReversalRevision(
    {
      targetType,
      targetId,
      version: latestRecord.version,
      snapshot: latestRecord.snapshot,
    },
    {
      targetType,
      targetId,
      version: source.version,
      snapshot: source.snapshot,
    },
    {
      reason: reason ?? `Reverted ${targetType} ${targetId} to version ${source.version}`,
    },
  );

  return { status: "ok", reversal };
}