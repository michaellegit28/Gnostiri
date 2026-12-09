'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { planRibbon, ribbonGradient } from '@/lib/gradient-ribbon';
import { useMotionOK } from '@/lib/motion';

/**
 * GradientText — an accent phrase whose colour reads as ONE ribbon.
 *
 * THE PROBLEM THIS FIXES. The old implementation painted a
 * `repeating-linear-gradient` across the element's BOX. A phrase that wraps
 * ("Prove everything." at 390px, and at 1440px too) is a box with two line
 * boxes in it, so BOTH lines sampled the same left-to-right ramp from the same
 * origin. The second word restarted the colour instead of continuing it, and
 * the animation drifted the two words further out of step. The colours had no
 * relationship to reading order — which is what "the effects aren't fitted"
 * looks like.
 *
 * THE FIX. The phrase gets a VIRTUAL AXIS: a horizontal coordinate that runs
 * through the words in reading order, however they wrap. Each word is drawn as
 * its own slice of one shared ramp, positioned by its offset on that axis, so
 * the colour flows continuously from the first word to the last — across a
 * line break if there is one. The geometry lives in src/lib/gradient-ribbon.ts
 * and is unit-tested there.
 *
 * MOTION. The ribbon drifts along its own axis, and the drift is the same
 * amount for every slice, so the colours stay in step. It obeys the OS
 * `prefers-reduced-motion` AND the app's own Reduce Motion / Lite Mode
 * switches (html.reduce-motion, html.lite-mode, html.lite) — the old version
 * only knew about the OS, so a learner who turned motion off in Settings
 * still got an animated gradient. With motion off, the ribbon is static and
 * no animation frame is scheduled at all.
 */

export interface GradientTextProps {
  children?: ReactNode;
  /** Ramp stops, in order. CSS expressions (`rgb(var(--electric-text))`) are fine. */
  colors?: string[];
  /** Seconds for one there-and-back sweep of the ribbon. */
  animationSpeed?: number;
  /** Ping-pong the sweep instead of jumping back at the end. */
  yoyo?: boolean;
  /** 0–1. A blurred copy of the ribbon behind it. */
  glow?: number;
  showBorder?: boolean;
  borderWidth?: number;
  className?: string;
  style?: CSSProperties;
}

/** useLayoutEffect on the client, useEffect on the server (no SSR warning). */
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Whether motion is off right now — the OS switch AND the app's own three
 * class-based switches. Read straight from the DOM so the very first frame
 * already respects the learner's choice, before React state has caught up.
 */
function motionBlocked(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  const root = document.documentElement;
  return (
    root.classList.contains('reduce-motion') ||
    root.classList.contains('lite-mode') ||
    root.classList.contains('lite')
  );
}

/**
 * The phrase as words. A plain string splits on whitespace; anything else is
 * treated as a single unit so a caller passing markup still gets a ribbon.
 */
function phraseWords(children: ReactNode): string[] | null {
  if (typeof children === 'string') {
    const text = children.trim();
    return text ? text.split(/\s+/) : null;
  }
  if (Array.isArray(children) && children.every((c) => typeof c === 'string')) {
    const text = (children as string[]).join(' ').trim();
    return text ? text.split(/\s+/) : null;
  }
  return null;
}

export default function GradientText({
  children,
  colors = ['#5227FF', '#FF9FFC', '#B497CF'],
  animationSpeed = 8,
  yoyo = true,
  glow = 0,
  showBorder = false,
  borderWidth = 1.5,
  className = '',
  style,
}: GradientTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const axisLengthRef = useRef(0);
  const motionOK = useMotionOK();

  const palette = colors.length > 1 ? colors : [colors[0] ?? '#ffffff', colors[0] ?? '#ffffff'];
  const words = phraseWords(children);
  const needsBox = showBorder || glow > 0;

  /**
   * MEASURE. Each word's width, plus the width of the space between two
   * words, gives the axis. The space is measured from a hidden probe rather
   * than guessed, because the font size changes with the viewport and a space
   * is not a fixed number of pixels.
   *
   * The gap is set BEFORE the widths are read: the root is a shrink-to-fit
   * inline-flex, so its width depends on its content INCLUDING the gaps. Set
   * the gap first and the layout is already final when the widths are taken.
   */
  const measure = useRef(() => undefined);
  measure.current = () => {
    const root = rootRef.current;
    if (!root) return;

    const probe = root.querySelector<HTMLElement>('[data-gt-space]');
    const gap = probe ? probe.getBoundingClientRect().width : 0;
    root.style.setProperty('--gt-gap', `${gap}px`);

    const wordEls = Array.from(root.querySelectorAll<HTMLElement>('[data-gt-word]'));
    if (wordEls.length === 0) return;

    const measured = wordEls.map((el) => ({
      text: el.textContent ?? '',
      width: el.getBoundingClientRect().width,
    }));

    const plan = planRibbon(measured, gap);
    axisLengthRef.current = plan.total;
    root.style.setProperty('--gt-v', `${plan.total}px`);
    wordEls.forEach((el, i) => {
      const slice = plan.slices[i];
      if (slice) el.style.setProperty('--gt-x', `${slice.offset}px`);
    });
  };

  // Measure before the first paint, and again whenever the box changes.
  useIsomorphicLayoutEffect(() => {
    measure.current();
    const root = rootRef.current;
    if (!root) return undefined;

    const observer = new ResizeObserver(() => measure.current());
    observer.observe(root);
    // Web fonts change the widths after first paint.
    document.fonts?.ready?.then(() => measure.current()).catch(() => undefined);
    return () => observer.disconnect();
  }, []);

  // The drift along the axis. Written straight to the DOM: a React state
  // update per frame would re-render the tree sixty times a second.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const paint = (drift: number) => root.style.setProperty('--gt-d', `${drift}px`);

    // Motion off, or the app's own switch on: a still ribbon, and no frames.
    if (!motionOK || motionBlocked()) {
      paint(0);
      return undefined;
    }

    const speed = Math.max(0.2, animationSpeed);
    let raf = 0;
    let last = 0;
    let elapsed = 0;
    let alive = true;
    let visible = true;

    const tick = (now: number) => {
      raf = 0;
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed += dt;

      // The sweep runs on the time since THIS component started, not on the
      // page's time origin: otherwise a slow load starts the ribbon halfway
      // through its sweep, and scrolling it into view later would pick up an
      // arbitrary phase.
      const cycle = elapsed / speed;
      const swing = cycle % 2;
      const t = yoyo ? (swing < 1 ? swing : 2 - swing) : cycle % 1;
      paint(t * axisLengthRef.current);

      // Off screen: stop asking for frames. Coming back in re-arms them.
      if (!visible) return;
      raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (raf || !alive) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) wake();
    });
    observer.observe(root);

    paint(0);
    wake();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [motionOK, animationSpeed, yoyo]);

  // The slice: one shared ramp, sized to the whole axis, positioned so this
  // word shows exactly its piece of it.
  const sliceClass =
    'inline-block [background-image:var(--gt-gradient)] [background-size:var(--gt-v)_100%] ' +
    '[background-position-x:calc(-1*(var(--gt-x)+var(--gt-d)))] [background-repeat:repeat-x] ' +
    'bg-clip-text [-webkit-background-clip:text] [-webkit-text-fill-color:transparent]';

  const wordNodes = words
    ? words.map((word, i) => (
        <span key={`${word}-${i}`} data-gt-word="" className={sliceClass}>
          {word}
        </span>
      ))
    : (
        <span data-gt-word="" className={sliceClass}>
          {children}
        </span>
      );

  return (
    <span
      ref={rootRef}
      className={
        needsBox
          ? `relative inline-flex max-w-full flex-wrap items-center isolate [column-gap:var(--gt-gap,0px)] ${showBorder ? 'px-[0.75em] py-[0.35em] rounded-full before:content-[] before:absolute before:inset-0 before:p-[var(--gt-border)] before:rounded-[inherit] before:[background-image:var(--gt-gradient)] before:[-webkit-mask:linear-gradient(#000_0_0)_content-box,linear-gradient(#000_0_0)] before:[-webkit-mask-composite:xor] before:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)] before:pointer-events-none' : ''}${className ? ` ${className}` : ''}`
          : `relative inline-flex max-w-full flex-wrap items-center isolate [column-gap:var(--gt-gap,0px)] ${className ? `${className} ` : ''}`
      }
      style={
        {
          '--gt-gradient': ribbonGradient(palette),
          '--gt-border': `${borderWidth}px`,
          '--gt-glow': clamp(glow, 0, 1),
          ...style,
        } as CSSProperties
      }
    >
      {wordNodes}
      {/* The space between two words, measured rather than guessed. It is out
          of flow, so it never takes part in the layout. */}
      <span
        data-gt-space=""
        aria-hidden="true"
        style={{ position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', pointerEvents: 'none' }}
      >
        {' '}
      </span>
      {glow > 0 ? (
        <span
          className="absolute inset-0 -z-10 flex flex-wrap items-center [column-gap:var(--gt-gap,0px)] [filter:blur(0.3em)_saturate(1.4)] opacity-[var(--gt-glow)] pointer-events-none select-none"
          aria-hidden="true"
        >
          {wordNodes}
        </span>
      ) : null}
    </span>
  );
}
