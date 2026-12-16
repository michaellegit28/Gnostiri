import type { ReactNode } from "react";
import { useStore } from "../lib/store";
import { Button, EmptyState, ErrorState, Skeleton } from "./ui";

/* ─────────────────────────────────────────────────────────────────────────────
   DATA STATES
   The review bar can force every data surface into loading, empty or error.
   Each screen says what its own skeleton, empty state and error state look
   like; this component picks one. In production the same three branches are
   driven by the data, not by a switch.
   ──────────────────────────────────────────────────────────────────────────── */

export function DataStates({
  loading,
  empty,
  error,
  children,
}: {
  loading: ReactNode;
  empty?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}) {
  const { state } = useStore();
  if (state.dataState === "loading") return <>{loading}</>;
  if (state.dataState === "empty")
    return (
      <>
        {empty ?? (
          <EmptyState title="Nothing here yet" description="This will fill in as soon as there is something to show." />
        )}
      </>
    );
  if (state.dataState === "error")
    return (
      <>
        {error ?? (
          <ErrorState
            description="The connection dropped before this could load. Your progress is saved."
            action={<RetryButton />}
          />
        )}
      </>
    );
  return <>{children}</>;
}

export function RetryButton() {
  const { setDataState } = useStore();
  return <Button onClick={() => setDataState("normal")}>Try again</Button>;
}

/** A neutral page skeleton: a heading, a line of text and three plates. */
export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-3 h-9 w-2/3 max-w-md" />
      <Skeleton className="mt-3 h-4 w-full max-w-xl" />
      <div className="mt-8 space-y-4">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-md" />
        ))}
      </div>
    </div>
  );
}

export { EmptyState };
