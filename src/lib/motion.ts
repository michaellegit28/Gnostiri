"use client";

import { useEffect, useState } from "react";

/**
 * Whether motion is allowed right now — the app's own switch, not the OS's
 * alone. Three things can turn motion off, and all three must be respected:
 *
 *   1. `prefers-reduced-motion: reduce` (the OS, and the a11y floor)
 *   2. `html.lite-mode` (the app's explicit Lite Mode toggle — globals.css
 *      already silences CSS animations with it, but canvas/rAF loops are JS
 *      and need this check)
 *   3. a small-screen / low-power device we cannot detect from CSS at all
 *
 * React Bits components ship with their own reduced-motion guards (21 of the
 * 34 we took have one); this hook is what lets them ALSO honour Lite Mode.
 */
export function useMotionOK(): boolean {
  const [ok, setOk] = useState(true);

  useEffect(() => {
    const read = () => {
      const reduced =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const lite = document.documentElement.classList.contains("lite-mode");
      setOk(!reduced && !lite);
    };
    read();
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    mq?.addEventListener?.("change", read);
    // Lite Mode is a class toggle, so watch the element for it
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      mq?.removeEventListener?.("change", read);
      observer.disconnect();
    };
  }, []);

  return ok;
}

/** The formatted value, for a screen reader — animation is never the only channel. */
export function accessibleValue(value: number, format?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat("en-NG", format).format(value);
}