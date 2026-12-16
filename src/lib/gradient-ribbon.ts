/**
 * The virtual axis for a gradient phrase.
 *
 * A gradient painted across an element's BOX does not know where the words
 * are. When the phrase wraps, each line samples the ramp from the same origin,
 * so the second word restarts the colour and the phrase stops reading as one
 * ribbon.
 *
 * This module gives the phrase an axis that runs through the words in READING
 * ORDER, whatever the wrapping. Each word is then drawn as its own slice of
 * one shared ramp, positioned by its offset on that axis — so the colour flows
 * continuously from the first word to the last, across a line break if there
 * is one.
 *
 * Pure functions only: no DOM, no React. The component measures, this plans.
 */

export interface RibbonWord {
  text: string;
  /** Rendered width of the word in CSS pixels. */
  width: number;
}

export interface RibbonSlice {
  text: string;
  /** Distance from the start of the axis to the start of this word. */
  offset: number;
  width: number;
}

export interface RibbonPlan {
  /** Length of the whole axis: every word plus the gaps between them. */
  total: number;
  slices: RibbonSlice[];
}

export interface RibbonCoverage {
  from: number;
  to: number;
}

const finite = (n: number, fallback = 0): number =>
  typeof n === "number" && Number.isFinite(n) ? n : fallback;

/**
 * Lay the words out along the axis. The gap is the width of the space between
 * two words; it is part of the axis, because the colour has to cross it.
 */
export function planRibbon(words: RibbonWord[], gap: number): RibbonPlan {
  const space = Math.max(0, finite(gap));
  const slices: RibbonSlice[] = [];
  let cursor = 0;

  for (const word of words) {
    const width = Math.max(0, finite(word.width));
    slices.push({ text: word.text, offset: cursor, width });
    cursor += width + space;
  }

  // No trailing gap: the axis ends where the last word ends.
  const total = slices.length > 0 ? Math.max(0, cursor - space) : 0;
  return { total, slices };
}

/**
 * Where each slice sits on the axis once the ribbon has drifted by `drift`.
 * The drift moves every slice by the same amount, which is what keeps the
 * colours in step while the ribbon flows.
 */
export function sliceCoverage(plan: RibbonPlan, drift = 0): RibbonCoverage[] {
  const d = finite(drift);
  return plan.slices.map((slice) => ({
    from: slice.offset + d,
    to: slice.offset + slice.width + d,
  }));
}

/** Trim trailing zeros so the stops read "0%", "50%", "100%". */
function pct(value: number): string {
  return `${Number(value.toFixed(2))}%`;
}

/**
 * The ramp itself: a repeating horizontal gradient, so a drift of exactly one
 * axis length lands on the same colours again and the loop has no seam.
 */
export function ribbonGradient(colors: string[]): string {
  const list = colors.filter((c) => typeof c === "string" && c.trim().length > 0);
  if (list.length === 0) return "repeating-linear-gradient(90deg, currentColor 0%, currentColor 100%)";
  if (list.length === 1) {
    return `repeating-linear-gradient(90deg, ${list[0]} 0%, ${list[0]} 100%)`;
  }
  const stops = list.map((c, i) => `${c} ${pct((i / (list.length - 1)) * 100)}`);
  return `repeating-linear-gradient(90deg, ${stops.join(", ")})`;
}

/**
 * The three colours the accent ramp is built from, sampled off the live
 * theme. The stops are CSS expressions (`rgb(var(--electric-text))`), so the
 * browser resolves them per theme; we only need their order.
 */
export function accentStops(): string[] {
  return ["rgb(var(--electric-text))", "rgb(var(--gold-text))", "rgb(var(--cyan-text))"];
}
