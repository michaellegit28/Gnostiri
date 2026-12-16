/**
 * Gnostiri marks — one image mark, deployed, and three vector alternates.
 *
 * The deployed mark is an image: the black hole, cut from one master by
 * tools/build-brand-assets.mjs and seated on a dark tile so it reads on every
 * ground. An image cannot be recoloured by the theme or scaled from a path, so
 * it ships in two optical sizes — a tight crop for the 16–48px the app renders
 * and the full crop above that — and the tab and app icons are rendered from
 * the same master.
 *
 * The three vector directions stay as alternates. They were the deployed
 * identity until 2026-12-16, and they are why this file is a catalogue at all:
 * /brand renders every direction at real sizes, and one constant moves the
 * product between them. Each is built from the same idea family and the same
 * brass-gold scale as the app palette (brand-constants.ts).
 *
 *   A · TERMINAL — a solid G with a round terminal, and the spark of
 *     understanding at its open shoulder. Solid fills survive small sizes
 *     where strokes do not; the spark is the distinctive silhouette.
 *   B · LEVELS — three ascending bars, the shortest at the bottom.
 *     The product's actual loop: study, practise, prove.
 *   C · CODEX — an open book with the spark of understanding above it.
 *   D · ACCRETION — the image. Deployed.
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
/**
 * The G's upper terminal is the authored beak path — the pill the first
 * version floated at the ring's shoulder — rotated onto the bowl's tangent and
 * scaled to the stroke, so it seats as a clean round cap and the silhouette
 * keeps the one move that made this direction distinctive.
 *
 * A gradient is painted in the *element's* user space, so the cap's transform
 * would drag the brand gradient along with it and leave a tonal step where the
 * cap meets the bowl. The cap therefore fills from a second gradient whose
 * vector is the same one pulled back through that transform: on screen the two
 * fills are identical, and the join is invisible at any size.
 */
const TERMINAL_CAP = "translate(24.15 11.48) rotate(10) scale(0.9236 1.2585) rotate(49.2) translate(-38.5 -18.2)";
const TERMINAL_CAP_FILL = "translate(38.5 18.2) rotate(-49.2) scale(1.0827 0.7946) rotate(-10) translate(-24.15 -11.48)";

export function TerminalMark({ size = 32, className }: { size?: number | string; className?: string }) {
  const id = gradientId("terminal");
  const capId = `${id}-cap`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" role="img" aria-label="Gnostiri" className={`shrink-0 ${className ?? ""}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="48" x2="48" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={BRAND_GOLD} />
          <stop offset="100%" stopColor={BRAND_GOLD_LIGHT} />
        </linearGradient>
        <linearGradient id={capId} x1="0" y1="48" x2="48" y2="0" gradientUnits="userSpaceOnUse" gradientTransform={TERMINAL_CAP_FILL}>
          <stop offset="0%" stopColor={BRAND_GOLD} />
          <stop offset="100%" stopColor={BRAND_GOLD_LIGHT} />
        </linearGradient>
      </defs>
      {/* the bowl: a solid ring sector, open at the upper right */}
      <path fillRule="evenodd" clipRule="evenodd" fill={`url(#${id})`} d="M24.89 7.3A19.5 19.5 0 1 0 41 26.5L32.5 26.5A11 11 0 1 1 23.41 15.67Z" />
      {/* the bar, closing the G on the right — its outer edge is the bowl's own arc */}
      <path fill={`url(#${id})`} d="M21.5 22.75H40.64A19.5 19.5 0 0 1 40.64 30.25H21.5a3.75 3.75 0 0 1 0-7.5Z" />
      {/* the terminal — the beak, seated as a round cap on the bowl */}
      <path fill={`url(#${capId})`} transform={TERMINAL_CAP} d="M37.5 14.2a3.4 3.4 0 0 1 5.2 4.3l-3.1 3.6a3.4 3.4 0 0 1-5.3-4.2l3.2-3.7Z" />
      {/* the spark of understanding, at the G's open shoulder */}
      <path fill={`url(#${id})`} d="M39.5 1.3Q40.81 8.19 47.7 9.5Q40.81 10.81 39.5 17.7Q38.19 10.81 31.3 9.5Q38.19 8.19 39.5 1.3Z" />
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

/* ── D · ACCRETION ────────────────────────────────────────────────────────── */
/**
 * The deployed mark: the black hole image on its tile. It is a raster, so it
 * has no path to scale — the two optical sizes are rendered from the master
 * (tools/build-brand-assets.mjs) and chosen here by the size the caller asks
 * for. The tile is what lets one image serve both grounds: the glow reads on
 * the dark themes, and on the light ones the tile carries it.
 */
const ACCRETION_SMALL = "/logo/gnostiri-mark-small.webp";
const ACCRETION_LARGE = "/logo/gnostiri-mark.webp";

export function AccretionMark({ size = 32, className }: { size?: number | string; className?: string }) {
  const src = typeof size === "number" && size > 48 ? ACCRETION_LARGE : ACCRETION_SMALL;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" role="img" aria-label="Gnostiri" className={`shrink-0 ${className ?? ""}`}>
      <image href={src} x="0" y="0" width="48" height="48" />
    </svg>
  );
}

/** Every direction, so the picker and the preview render the same source. */
export const MARKS = {
  accretion: { component: AccretionMark, name: "Accretion", note: "The black hole image on its tile. A tight crop serves the 16–48px the app renders; the full crop serves anything larger." },
  terminal: { component: TerminalMark, name: "Terminal", note: "A solid G with a round terminal and the spark of understanding at its open shoulder. Solid fills stay legible at 16px where strokes do not." },
  levels: { component: LevelsMark, name: "Levels", note: "Three ascending bars — study, practise, prove — with the top one lifting off the stack." },
  codex: { component: CodexMark, name: "Codex", note: "An open book with the spark of understanding above it." },
} as const;

export type MarkId = keyof typeof MARKS;

/**
 * The deployed mark. One constant moves every surface that renders ActiveMark;
 * the tab and app icons are rendered from the same master, not from here.
 */
export const ACTIVE_MARK: MarkId = "accretion";

export function ActiveMark({ size = 32, className }: { size?: number | string; className?: string }) {
  const Mark = MARKS[ACTIVE_MARK].component;
  return <Mark size={size} className={className} />;
}

/** The ink used when a mark sits on a light or dark field — never the gradient alone. */
export const MARK_INK = { onLight: BRAND_NAVY, onDark: BRAND_GOLD_LIGHT };