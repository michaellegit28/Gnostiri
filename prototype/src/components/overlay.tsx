import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { announce, useDismiss, useFocusTrap, useModal, useOverlayRoot } from "../lib/a11y";
import { useRoute } from "../lib/router";
import { cn } from "../lib/utils";
import { IconButton } from "./ui";

/* ─────────────────────────────────────────────────────────────────────────────
   OVERLAYS
   Dialog (centred on tablet and up, a bottom sheet on a phone), Sheet (a side
   panel), Popover (non-modal) and toasts. Modals trap focus, close on Escape,
   restore focus to the opener, and mark the rest of the app inert.
   ──────────────────────────────────────────────────────────────────────────── */

const DIALOG_SIZE = {
  sm: "@tablet:max-w-md",
  md: "@tablet:max-w-lg",
  lg: "@tablet:max-w-2xl",
};

export function Dialog({
  title,
  description,
  onClose,
  children,
  footer,
  size = "md",
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof DIALOG_SIZE;
}) {
  const root = useOverlayRoot();
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  useModal();
  useFocusTrap(panel, true, onClose);
  if (!root) return null;
  return createPortal(
    <div className="fixed inset-0 z-overlay flex items-end justify-center @tablet:items-center @tablet:p-6">
      <div className="absolute inset-0 animate-fade-in bg-scrim" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          "dialog-panel relative z-10 flex max-h-[92%] w-full flex-col overflow-hidden rounded-t-lg border border-line bg-surface shadow-overlay @tablet:max-h-full @tablet:rounded-lg",
          DIALOG_SIZE[size],
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-title text-ink">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-body-sm text-muted">
                {description}
              </p>
            )}
          </div>
          <IconButton label="Close" size="sm" onClick={onClose}>
            <X className="h-4 w-4" aria-hidden />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    root,
  );
}

/** A bottom sheet on a phone, a right-hand panel from tablet up. */
export function Sheet({
  label,
  onClose,
  header,
  children,
  footer,
  panelClassName,
  bodyClassName,
}: {
  label: string;
  onClose: () => void;
  header?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  panelClassName?: string;
  bodyClassName?: string;
}) {
  const root = useOverlayRoot();
  const panel = useRef<HTMLDivElement>(null);
  useModal();
  useFocusTrap(panel, true, onClose);
  if (!root) return null;
  return createPortal(
    <div className="fixed inset-0 z-overlay flex items-end justify-end @tablet:items-stretch">
      <div className="absolute inset-0 animate-fade-in bg-scrim" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cn(
          "sheet-panel relative z-10 flex max-h-[92%] w-full flex-col overflow-hidden rounded-t-lg border-t border-line bg-surface shadow-overlay @tablet:h-full @tablet:max-h-none @tablet:w-[var(--aside-w)] @tablet:rounded-none @tablet:border-l @tablet:border-t-0",
          panelClassName,
        )}
      >
        {header}
        <div className={cn("min-h-0 flex-1 overflow-y-auto", bodyClassName)}>{children}</div>
        {footer}
      </div>
    </div>,
    root,
  );
}

/** A non-modal panel anchored to its trigger. */
export function Popover({
  trigger,
  children,
  label,
  className,
  widthClass = "w-[min(22rem,calc(100cqw-2rem))]",
}: {
  trigger: (props: { open: boolean; toggle: () => void; ref: React.Ref<HTMLButtonElement> }) => ReactNode;
  children: (close: () => void) => ReactNode;
  label: string;
  className?: string;
  /** The panel's width as one class of its own: `cn` only joins strings, so a
   *  width inside `className` would sit beside the default and CSS order, not
   *  the caller, would decide which one applies. */
  widthClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const route = useRoute();
  // Following a link out of the panel navigates; the panel does not stay behind.
  useEffect(() => setOpen(false), [route.path]);
  const close = useCallback((restore = false) => {
    setOpen(false);
    if (restore) window.requestAnimationFrame(() => btn.current?.focus());
  }, []);
  useDismiss(wrap, open, () => close(true));

  // Anchor the panel under its trigger, start-aligned, and keep it on screen.
  // `right-0` alone would hang a wide panel off the left edge whenever the
  // trigger sits near that edge — the rail's division switcher, for one.
  // Measured before paint, so the panel never lands in the wrong place first.
  useLayoutEffect(() => {
    if (!open) {
      setLeft(null);
      return;
    }
    const wrapEl = wrap.current;
    const panel = wrapEl?.querySelector<HTMLElement>(':scope > [role="dialog"]');
    const triggerEl = btn.current;
    if (!wrapEl || !panel || !triggerEl) return;
    const w = wrapEl.getBoundingClientRect();
    const t = triggerEl.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    const pad = 8;
    let x = t.left - w.left;
    if (t.left + p.width > window.innerWidth - pad) x = t.right - w.left - p.width;
    const lo = pad - w.left;
    const hi = window.innerWidth - pad - p.width - w.left;
    setLeft(x < lo ? lo : x > hi ? hi : x);
  }, [open]);

  return (
    <div ref={wrap} className="relative">
      {trigger({
        open,
        toggle: () => setOpen((o) => !o),
        ref: btn,
      })}
      {open && (
        <div
          role="dialog"
          aria-label={label}
          style={left === null ? undefined : { left }}
          className={cn(
            "absolute right-0 top-full z-popover mt-2 animate-fade-up rounded-md border border-line bg-surface shadow-raised",
            widthClass,
            className,
          )}
        >
          {children(() => close(false))}
        </div>
      )}
    </div>
  );
}

/* ── Toasts ──────────────────────────────────────────────────────────────────
   Visual confirmation of an action. The same message is sent to the app's one
   live region, so it is announced exactly once.                               */

type Toast = { id: number; message: string; tone: "info" | "success" | "warning" };
type Push = (message: string, tone?: Toast["tone"]) => void;

const ToastContext = createContext<Push>(() => {});

const TOAST_TONE: Record<Toast["tone"], { icon: typeof Info; cls: string }> = {
  info: { icon: Info, cls: "text-info-text" },
  success: { icon: CircleCheck, cls: "text-success-text" },
  warning: { icon: CircleAlert, cls: "text-warning-text" },
};

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const timer = useRef<number>();
  const start = useCallback(() => {
    timer.current = window.setTimeout(() => onDismiss(toast.id), 4_500);
  }, [onDismiss, toast.id]);
  const stop = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    start();
    return stop;
  }, [start, stop]);
  const { icon: Icon, cls } = TOAST_TONE[toast.tone];
  return (
    <div
      onMouseEnter={stop}
      onMouseLeave={start}
      onFocus={stop}
      onBlur={start}
      className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-center gap-3 rounded-sm border border-line bg-surface-2 px-4 py-3 text-body-sm text-ink shadow-raised"
    >
      <Icon className={cn("h-4 w-4 shrink-0", cls)} aria-hidden />
      <span className="min-w-0 flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-xs text-muted hover:bg-wash-hover hover:text-ink"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(1);
  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const push = useCallback<Push>((message, tone = "info") => {
    const id = next.current++;
    setToasts((list) => [...list.slice(-2), { id, message, tone }]);
    announce(message);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 bottom-24 z-toast flex flex-col items-center gap-2 px-4 @tablet:bottom-6"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
