import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import RevertButton from "./RevertButton";

export const dynamic = "force-dynamic";

const MAX_REVISIONS = 200;

// One declaration of what the revision history can reverse. A new content type
// gets a route first, then it joins this list — no per-row special cases.
const REVERSIBLE_TARGETS = [
  "question",
  "lesson",
  "course",
  "courseModule",
  "assessmentItem",
] as const;

/**
 * Admin content-revision history.
 *
 * This is the readable side of append-only versioning: what changed, who
 * changed it, why, and whether it was a reversal. Reversal itself always goes
 * through the admin API, so the browser never writes history directly.
 */
export default async function AdminContentRevisionsPage() {
  const { authorized, reason } = await requireAdmin();
  if (!authorized) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-3xl bg-bg px-5 py-12 text-ink md:p-10">
        <section role="alert" className="gn-card rounded-2xl border border-error/30 p-6 md:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-rose-300">Admin access unavailable</p>
          <h1 className="mt-2 font-serif text-2xl font-bold">Content history is locked</h1>
          <p className="mt-3 text-sm text-muted">
            {reason}. Set <code>ADMIN_EMAILS</code> to the comma-separated emails that may review content history.
          </p>
        </section>
      </main>
    );
  }

  let revisions: Array<{
    id: string;
    targetType: string;
    targetId: string;
    version: number;
    restoredFromVersion: number | null;
    changedById: string | null;
    changedByEmail: string | null;
    reason: string | null;
    createdAt: Date;
    changedBy: { name: string | null; email: string | null } | null;
  }> = [];

  try {
    revisions = await prisma.contentRevision.findMany({
      orderBy: { createdAt: "desc" },
      take: MAX_REVISIONS,
      select: {
        id: true,
        targetType: true,
        targetId: true,
        version: true,
        restoredFromVersion: true,
        changedById: true,
        changedByEmail: true,
        reason: true,
        createdAt: true,
        changedBy: { select: { name: true, email: true } },
      },
    });
  } catch {
    return (
      <main className="mx-auto min-h-screen w-full max-w-3xl bg-bg px-5 py-12 text-ink md:p-10">
        <section role="alert" className="gn-card rounded-2xl border border-warning/40 p-6 md:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-warning-text">History unavailable</p>
          <h1 className="mt-2 font-serif text-2xl font-bold">Content history is not provisioned</h1>
          <p className="mt-3 text-sm text-muted">
            Apply the additive <code>ContentRevision</code> migration before reviewing content history.
          </p>
        </section>
      </main>
    );
  }

  const latestByTarget = new Map<string, number>();
  for (const revision of revisions) {
    const key = `${revision.targetType}:${revision.targetId}`;
    latestByTarget.set(key, Math.max(latestByTarget.get(key) ?? 0, revision.version));
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl space-y-8 bg-bg px-5 py-8 text-ink md:p-10">
      <header className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-text">Admin</p>
        <h1 className="font-serif text-3xl font-bold">Content revision history</h1>
        <p className="max-w-3xl text-sm text-muted">
          Append-only history. A reversal writes a new revision carrying an earlier snapshot forward — it never deletes
          or rewrites history. Questions, lessons, courses, course modules and assessment items each have an admin
          reversal route.
        </p>
      </header>

      {revisions.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-5 text-sm text-muted">
          No content revisions have been recorded yet.
        </p>
      ) : (
        <section aria-label="Content revisions" className="gn-card overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[1000px] text-sm">
            <caption className="sr-only">Append-only content revision history</caption>
            <thead className="bg-surface-2 text-left text-muted">
              <tr>
                <th scope="col" className="p-3">Created</th>
                <th scope="col" className="p-3">Target</th>
                <th scope="col" className="p-3">Version</th>
                <th scope="col" className="p-3">Changed by</th>
                <th scope="col" className="p-3">Reason</th>
                <th scope="col" className="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {revisions.map((revision) => {
                const key = `${revision.targetType}:${revision.targetId}`;
                const latestVersion = latestByTarget.get(key) ?? revision.version;
                const isLatest = revision.version === latestVersion;
                const actor = revision.changedBy?.email || revision.changedByEmail || revision.changedBy?.name || "Unknown administrator";
                return (
                  <tr key={revision.id} className="border-t border-line align-top">
                    <td className="whitespace-nowrap p-3 text-xs text-muted">
                      <time dateTime={revision.createdAt.toISOString()}>{revision.createdAt.toISOString().slice(0, 10)}</time>
                    </td>
                    <td className="max-w-sm p-3">
                      <div className="font-semibold">{revision.targetType}</div>
                      <div className="mt-1 break-all text-xs text-muted">{revision.targetId}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-mono text-xs font-semibold">v{revision.version}</div>
                      {revision.restoredFromVersion != null && (
                        <div className="mt-1 text-xs text-gold-text">restored from v{revision.restoredFromVersion}</div>
                      )}
                    </td>
                    <td className="max-w-[14rem] p-3 break-all text-xs">{actor}</td>
                    <td className="max-w-sm p-3 text-xs text-muted">{revision.reason ?? "—"}</td>
                    <td className="p-3">
                      {(REVERSIBLE_TARGETS as readonly string[]).includes(revision.targetType) ? (
                        <RevertButton
                          targetType={revision.targetType}
                          targetId={revision.targetId}
                          version={revision.version}
                          isLatest={isLatest}
                        />
                      ) : (
                        <span className="text-xs text-muted">No reversal route for this type yet</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}