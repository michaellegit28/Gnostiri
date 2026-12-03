/**
 * Gnostiri marks — three authored directions, one deployed.
 *
 * Hand-authored vector, for the reasons a generated image cannot serve: a mark
 * must stay crisp at 16px in a browser tab, recolour with the live theme, and
 * sit in one file with no raster payload. Every direction here is built from
 * the same idea family and the same brass-gold scale as the app palette
 * (src/components/brand/brand-constants.ts).
 *
 *   A · TERMINAL — a solid G whose terminal is cut into an upward beak.
 *     Solid fills survive small sizes where strokes do not; the cut is the
 *     distinctive silhouette. Deployed by default.
 *   B · LEVELS — three ascending bars, the shortest at the bottom.
 *     The product's actual loop: study, practise, prove.
 *   C · CODEX — an open book with the spark of understanding above it.
 *
 * /brand renders all three at real sizes so the choice is made by looking.
 */

import { BRAND_GOLD, BRAND_GOLD_LIGHT, BRAND_NAVY } from "./brand-constants";

const gradientId = (name: string) => `gnostiri-${name}`;

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="48" x2="48" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={BRAND_GOLD} />
        <stop offset="100%" stopColor={BRAND_GOLD_LIGHT} />
      </linearGradient>
    </defs>
  );
}

/* ── A · TERMINAL ─────────────────────────────────────────────────────────── */
export function TerminalMark({ size = 32, className }: { size?: number | string; className?: string }) {
  const id = gradientId("terminal");
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" role="img" aria-label="Gnostiri" className={`shrink-0 ${className ?? ""}`}>
      <Defs id={id} />
      {/* the bowl: a solid annulus, so the silhouette reads at any size */}
      <path fillRule="evenodd" clipRule="evenodd" fill={`url(#${id})`} d="M24 6a18 18 0 1 0 0 36 18 18 0 0 0 0-36Zm0 8.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19Z" />
      {/* the bar, closing the G on the right */}
      <rect x="24" y="20.5" width="15" height="7" rx="3.5" fill={`url(#${id})`} />
      {/* the terminal, cut into an upward beak — the one distinctive move */}
      <path fill={`url(#${id})`} d="M37.5 14.2a3.4 3.4 0 0 1 5.2 4.3l-3.1 3.6a3.4 3.4 0 0 1-5.3-4.2l3.2-3.7Z" />
      <rect x="33.5" y="21" width="10.5" height="6" rx="3" fill={`url(#${id})`} />
    </svg>
  );
}

/* ── B · LEVELS ───────────────────────────────────────────────────────────── */
export function LevelsMark({ size = 32, className }: { size?: number | string; className?: string }) {
  const id = gradientId("levels");
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" role="img" aria-label="Gnostiri" className={`shrink-0 ${className ?? ""}`}>
      <Defs id={id} />
      <rect x="8" y="33" width="14" height="5" rx="2.5" fill={`url(#${id})`} opacity="0.55" />
      <rect x="8" y="25" width="21" height="5" rx="2.5" fill={`url(#${id})`} opacity="0.75" />
      <rect x="8" y="17" width="28" height="5" rx="2.5" fill={`url(#${id})`} />
      {/* the top bar lifts off the stack — the prove step */}
      <path fill={`url(#${id})`} d="M32.5 8.6a3.2 3.2 0 0 1 5 4l-3 3.5a3.2 3.2 0 0 1-5-4l3-3.5Z" />
    </svg>
  );
}

/* ── C · CODEX ────────────────────────────────────────────────────────────── */
export function CodexMark({ size = 32, className }: { size?: number | string; className?: string }) {
  const id = gradientId("codex");
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" role="img" aria-label="Gnostiri" className={`shrink-0 ${className ?? ""}`}>
      <Defs id={id} />
      <path stroke={`url(#${id})`} strokeWidth="4.5" strokeLinecap="round" d="M9 30c7-6 23-6 30 0M9 37c7-6 23-6 30 0" />
      <path fill={`url(#${id})`} d="M24 4.4a4.6 4.6 0 0 1 2.6 8.3l-1.3 1.2a1.6 1.6 0 0 1-2.6 0l-1.3-1.2A4.6 4.6 0 0 1 24 4.4Z" />
      <circle cx="24" cy="20" r="2.4" fill={`url(#${id})`} />
    </svg>
  );
}

/** Every direction, so the picker and the preview render the same source. */
export const MARKS = {
  terminal: { component: TerminalMark, name: "Terminal", note: "A solid G whose terminal is cut into an upward beak. Solid fills stay legible at 16px where strokes do not." },
  levels: { component: LevelsMark, name: "Levels", note: "Three ascending bars — study, practise, prove — with the top one lifting off the stack." },
  codex: { component: CodexMark, name: "Codex", note: "An open book with the spark of understanding above it." },
} as const;

export type MarkId = keyof typeof MARKS;

/** The deployed mark. One constant moves the whole product's identity. */
export const ACTIVE_MARK: MarkId = "terminal";

export function ActiveMark({ size = 32, className }: { size?: number | string; className?: string }) {
  const Mark = MARKS[ACTIVE_MARK].component;
  return <Mark size={size} className={className} />;
}

/** The ink used when a mark sits on a light or dark field — never the gradient alone. */
export const MARK_INK = { onLight: BRAND_NAVY, onDark: BRAND_GOLD_LIGHT };