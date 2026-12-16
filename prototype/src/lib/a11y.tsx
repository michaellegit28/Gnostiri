import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { cn } from "./utils";

/* ── Screen-reader text ─────────────────────────────────────────────────── */

export function VisuallyHidden({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={cn("sr-only", className)}>{children}</span>;
}

/* ── One polite live region for the whole app ───────────────────────────────
   Route changes, search counts, tutor replies, competition events and setting
   changes all announce through this single node, so assistive technology hears
   one consistent voice instead of several competing regions.                    */

export function announce(message: string) {
  const el = document.getElementById("gn-live");
  if (!el) return;
  el.textContent = "";
  window.setTimeout(() => {
    el.textContent = message;
  }, 40);
}

export function LiveRegion() {
  return <div id="gn-live" role="status" aria-live="polite" aria-atomic="true" className="sr-only" />;
}

/* ── Focus management ───────────────────────────────────────────────────── */

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const visible = (el: HTMLElement) => el.getClientRects().length > 0;

/**
 * Traps Tab inside `ref` while `active`, moves focus into it on open, closes on
 * Escape, and returns focus to the element that had it before. The Escape
 * handler is kept in a ref so a caller can pass an inline function without
 * re-running the effect (which would steal focus on every render).
 */
export function useFocusTrap(ref: RefObject<HTMLElement>, active: boolean, onEscape?: () => void) {
  const escape = useRef(onEscape);
  escape.current = onEscape;

  useEffect(() => {
    if (!active) return;
    const root = ref.current;
    if (!root) return;
    const previous = document.activeElement as HTMLElement | null;
    const items = () => Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(visible);

    const start = root.querySelector<HTMLElement>("[data-autofocus]") ?? items()[0] ?? root;
    start.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        escape.current?.();
        return;
      }
      if (e.key !== "Tab") return;
      const list = items();
      if (list.length === 0) {
        e.preventDefault();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const activeEl = document.activeElement as HTMLElement;
      if (e.shiftKey && (activeEl === first || !root.contains(activeEl))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (activeEl === last || !root.contains(activeEl))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      previous?.focus?.({ preventScroll: true });
    };
  }, [ref, active]);
}

/** Closes a non-modal layer (popover, palette) on outside pointer or Escape. */
export function useDismiss(ref: RefObject<HTMLElement>, active: boolean, onDismiss: () => void) {
  const cb = useRef(onDismiss);
  cb.current = onDismiss;
  useEffect(() => {
    if (!active) return;
    const onPointer = (e: PointerEvent) => {
      const el = ref.current;
      if (el && !el.contains(e.target as Node)) cb.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cb.current();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, active]);
}

/* ── Overlay root ───────────────────────────────────────────────────────────
   Modals render into one container that is a sibling of the shell content.
   While any modal is open, the shell content is marked inert, so neither the
   keyboard nor a screen reader can leave the dialog.                           */

type OverlayValue = {
  root: HTMLElement | null;
  setRoot: (el: HTMLElement | null) => void;
  count: number;
  register: () => () => void;
};

const OverlayContext = createContext<OverlayValue | null>(null);

export function OverlayProvider({ children }: { children: ReactNode }) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [count, setCount] = useState(0);
  const register = useCallback(() => {
    setCount((c) => c + 1);
    return () => setCount((c) => Math.max(0, c - 1));
  }, []);
  return (
    <OverlayContext.Provider value={{ root, setRoot, count, register }}>
      {children}
    </OverlayContext.Provider>
  );
}

function useOverlay(): OverlayValue {
  const ctx = useContext(OverlayContext);
  if (!ctx) throw new Error("useOverlay must be used inside <OverlayProvider>");
  return ctx;
}

export const useOverlayRoot = () => useOverlay().root;
export const useOverlayCount = () => useOverlay().count;

/** The element every dialog and sheet portals into. Render it once, inside the app frame. */
export function OverlayRoot() {
  const { setRoot } = useOverlay();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setRoot(ref.current);
    return () => setRoot(null);
  }, [setRoot]);
  return <div id="overlay-root" ref={ref} />;
}

/** Marks the calling component as an open modal for as long as it is mounted. */
export function useModal() {
  const { register } = useOverlay();
  useEffect(() => register(), [register]);
}
