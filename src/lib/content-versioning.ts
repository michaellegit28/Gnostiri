// Content versioning and reversal — pure rules.
//
// A reversal is NOT "set the live row back". It is a NEW revision that carries
// the old snapshot forward, so history stays append-only and the rollback
// itself is auditable. Learner attempt records are never touched by this.

export interface RevisionTarget {
  targetType: string;
  targetId: string;
}

export interface ContentRevisionInput extends RevisionTarget {
  version: number;
  snapshot: unknown;
  restoredFromVersion?: number | null;
  changedById?: string | null;
  changedByEmail?: string | null;
  reason?: string | null;
}

export interface ReversalActor {
  changedById?: string | null;
  changedByEmail?: string | null;
  reason?: string | null;
}

/** The next version number for a target — one past the highest existing version. */
export function nextRevisionVersion(existingVersions: readonly number[]): number {
  const highest = existingVersions.reduce((max, version) => Math.max(max, version), 0);
  return highest + 1;
}

/**
 * Build the revision that reverses `latest` back to `source`.
 *
 * The new revision keeps the source snapshot, records who performed the
 * reversal, and names the version it restored. Nothing is deleted and nothing
 * is overwritten: this is the row an apply step writes.
 */
export function buildReversalRevision(
  latest: ContentRevisionInput,
  source: ContentRevisionInput,
  actor: ReversalActor,
): ContentRevisionInput {
  if (latest.targetType !== source.targetType || latest.targetId !== source.targetId) {
    throw new Error("A reversal must target the same content");
  }
  if (source.version >= latest.version) {
    throw new Error("A reversal must restore an earlier version");
  }

  return {
    targetType: latest.targetType,
    targetId: latest.targetId,
    version: nextRevisionVersion([latest.version]),
    snapshot: source.snapshot,
    restoredFromVersion: source.version,
    changedById: actor.changedById ?? null,
    changedByEmail: actor.changedByEmail ?? null,
    reason: actor.reason ?? null,
  };
}