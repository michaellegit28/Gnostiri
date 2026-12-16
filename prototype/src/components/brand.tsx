import { useId } from "react";
import { cn } from "../lib/utils";

/* ── The Gnostiri mark ──────────────────────────────────────────────────────
   The Terminal mark: a solid G with a round terminal and the spark of
   understanding at its open shoulder. The geometry is the production mark's
   (src/components/brand/marks.tsx), so the prototype and the app agree. It is
   drawn here as plain SVG with no dependency on the app's component tree.     */

const GOLD = "#F5A623";
const GOLD_LIGHT = "#F0BE5F";
const CAP = "translate(24.15 11.48) rotate(10) scale(0.9236 1.2585) rotate(49.2) translate(-38.5 -18.2)";
const CAP_FILL = "translate(38.5 18.2) rotate(-49.2) scale(1.0827 0.7946) rotate(-10) translate(-24.15 -11.48)";
const SPARK_D = "M39.5 1.3Q40.81 8.19 47.7 9.5Q40.81 10.81 39.5 17.7Q38.19 10.81 31.3 9.5Q38.19 8.19 39.5 1.3Z";

export function Mark({
  size = 32,
  className,
  tile = false,
}: {
  size?: number;
  className?: string;
  /** Seat the mark on its navy tile, as in the app icon. */
  tile?: boolean;
}) {
  // Gradient ids must be unique per instance: a hidden copy with the same id
  // would make every other copy paint with the wrong fill.
  const raw = useId();
  const id = `gn-${raw.replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label="Gnostiri"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="48" x2="48" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={GOLD} />
          <stop offset="100%" stopColor={GOLD_LIGHT} />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="48" x2="48" y2="0" gradientUnits="userSpaceOnUse" gradientTransform={CAP_FILL}>
          <stop offset="0%" stopColor={GOLD} />
          <stop offset="100%" stopColor={GOLD_LIGHT} />
        </linearGradient>
      </defs>
      {tile && <rect width="48" height="48" rx="11" fill="#0A0F1E" />}
      <g transform={tile ? "translate(24 24) scale(0.82) translate(-24.85 -23.65)" : undefined}>
        <path fillRule="evenodd" clipRule="evenodd" fill={`url(#${id})`} d="M24.89 7.3A19.5 19.5 0 1 0 41 26.5L32.5 26.5A11 11 0 1 1 23.41 15.67Z" />
        <path fill={`url(#${id})`} d="M21.5 22.75H40.64A19.5 19.5 0 0 1 40.64 30.25H21.5a3.75 3.75 0 0 1 0-7.5Z" />
        <path fill={`url(#${id}c)`} transform={CAP} d="M37.5 14.2a3.4 3.4 0 0 1 5.2 4.3l-3.1 3.6a3.4 3.4 0 0 1-5.3-4.2l3.2-3.7Z" />
        <path fill={`url(#${id})`} d={SPARK_D} />
      </g>
    </svg>
  );
}

/** The spark alone: the product's mark for the Tutor and for moments of insight. */
export function Spark({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="31 1 17 17" fill="currentColor" aria-hidden="true" className={cn("shrink-0", className)}>
      <path d={SPARK_D} />
    </svg>
  );
}

export function Wordmark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Mark size={size} />
      <span className="font-display text-title font-semibold tracking-tight text-ink">Gnostiri</span>
    </span>
  );
}
