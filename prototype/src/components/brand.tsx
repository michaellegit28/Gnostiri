import markLarge from "../assets/gnostiri-mark.webp";
import markSmall from "../assets/gnostiri-mark-small.webp";
import { cn } from "../lib/utils";

/* ── The Gnostiri mark ──────────────────────────────────────────────────────
   The deployed identity: the black hole, cut from one master by the app's
   tools/build-brand-assets.mjs and seated on a dark tile so that it reads on
   every ground. It ships in two optical sizes, exactly as in production
   (public/logo): a tight crop for 16–48 px, the full crop above that.        */

export function Mark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <img
      src={size <= 48 ? markSmall : markLarge}
      width={size}
      height={size}
      alt="Gnostiri"
      draggable={false}
      className={cn("shrink-0 select-none rounded-[24%]", className)}
    />
  );
}

/**
 * The AI's glyph: a ringed body, drawn after the mark's silhouette. It is the
 * product's sign for "Gnostiri is here", and it replaces the sparkle that
 * every other AI product uses. It is never used for anything else.
 */
export function Orbit({ size = 16, className, busy = false }: { size?: number; className?: string; busy?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
      className={cn("shrink-0", busy && "animate-orbit", className)}
    >
      {/* The far half of the disk is broken where the body hides it; the near
          half passes in front of the body. */}
      <path d="M2.49 15.09A10 3.4 -18 0 1 7.32 10.23" />
      <path d="M14.74 7.82A10 3.4 -18 0 1 21.51 8.91" />
      <circle cx="12" cy="12" r="5" strokeWidth="2" />
      <path d="M21.51 8.91A10 3.4 -18 0 1 2.49 15.09" />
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
