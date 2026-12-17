import type { ReactNode } from "react";
import { useStore } from "../lib/store";
import { Button, EmptyState, ErrorState } from "./ui";
import { WorkspaceSkeleton } from "./workspace/Workspace";

/* ─────────────────────────────────────────────────────────────────────────────
   DATA STATES
   The review bar can force every data surface into loading, empty or error.
   Each workspace says what its own three states look like; this component
   picks one. In production the same three branches are driven by the data,
   not by a switch.
   ──────────────────────────────────────────────────────────────────────────── */

export function DataStates({
  loading,
  empty,
  error,
  children,
}: {
  loading?: ReactNode;
  empty: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}) {
  const { state } = useStore();
  if (state.dataState === "loading") return <>{loading ?? <WorkspaceSkeleton />}</>;
  if (state.dataState === "empty") return <>{empty}</>;
  if (state.dataState === "error")
    return (
      <>
        {error ?? (
          <ErrorState
            title="This could not load"
            description="The connection dropped before the page finished loading. Nothing you have written or decided was lost."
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

export { EmptyState, ErrorState };
