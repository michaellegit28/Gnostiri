import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import {
  CircleAlert,
  Inbox,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import { announce, VisuallyHidden } from "../lib/a11y";
import { Link } from "../lib/router";
import { avatarTone, clamp, cn, fmtClock, initials } from "../lib/utils";
import type { SubjectKey } from "../data/types";

/* ─────────────────────────────────────────────────────────────────────────────
   PRIMITIVES
   Button, IconButton, Plate, PlateLink, Badge, Progress, Ring, Sparkline,
   Countdown, Avatar, Kbd, PageHeader, SectionHeader, Metric, Skeleton,
   EmptyState, ErrorState, Chip, Meter, Input.
   ──────────────────────────────────────────────────────────────────────────── */

export const subjectColor = (key: SubjectKey) => `rgb(var(--subj-${key}))`;

/* ── Button ─────────────────────────────────────────────────────────────── */

export type ButtonVariant = "primary" | "secondary" | "ghost" | "ai" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm font-medium select-none transition-[background-color,border-color,color,box-shadow,transform] duration-fast ease-standard active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45";

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-on hover:bg-accent-hover",
  secondary: "border border-line bg-surface-2 text-ink hover:border-line-strong hover:bg-wash-hover",
  ghost: "text-muted hover:bg-wash-hover hover:text-ink",
  /* The AI action. A gold edge and a gold wash, never a gold fill: gold is a
     light, and an action is not a light. */
  ai: "border border-gold/40 bg-gold/10 text-gold-text hover:border-gold/60 hover:bg-gold/20",
  danger: "border border-danger/30 bg-danger/15 text-danger-text hover:bg-danger/25",
};

/* Heights come from the division's temper tokens. Below the laptop
   breakpoint every target is at least 44px, whatever the division sets. */
const BUTTON_SIZE: Record<ButtonSize, string> = {
  sm: "h-control-sm min-h-[44px] px-3.5 text-body-sm @laptop:min-h-0",
  md: "h-control-md min-h-[44px] px-5 text-body @laptop:min-h-0",
  lg: "h-control-lg px-6 text-body",
};

type ButtonOwnProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Render as a router link: navigation that looks like an action. */
  to?: string;
  loading?: boolean;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  block?: boolean;
  children?: ReactNode;
};

export type ButtonProps = ButtonOwnProps & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

export function Button({
  variant = "primary",
  size = "md",
  to,
  loading = false,
  icon: Icon,
  iconRight: IconRight,
  block = false,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  const cls = cn(BUTTON_BASE, BUTTON_VARIANT[variant], BUTTON_SIZE[size], block && "w-full", className);
  const inner = (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
      ) : Icon ? (
        <Icon className="h-4 w-4 shrink-0" aria-hidden />
      ) : null}
      {children}
      {IconRight && !loading ? <IconRight className="h-4 w-4 shrink-0" aria-hidden /> : null}
    </>
  );
  if (to) {
    return (
      <Link
        to={to}
        className={cls}
        aria-disabled={disabled || loading || undefined}
        {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {inner}
      </Link>
    );
  }
  return (
    <button className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {inner}
    </button>
  );
}

type IconButtonProps = {
  label: string;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  to?: string;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label">;

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = "ghost", size = "md", to, className, children, ...rest },
  ref,
) {
  const cls = cn(
    BUTTON_BASE,
    BUTTON_VARIANT[variant],
    size === "sm" ? "h-11 w-11 @laptop:h-control-sm @laptop:w-control-sm" : "h-control-md w-control-md min-h-[44px] min-w-[44px]",
    "relative shrink-0 p-0",
    className,
  );
  if (to) {
    return (
      <Link to={to} aria-label={label} title={label} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button ref={ref} type="button" aria-label={label} title={label} className={cls} {...rest}>
      {children}
    </button>
  );
});

/* ── Plate: the one card ────────────────────────────────────────────────── */

export type PlateVariant = "default" | "inset" | "quiet" | "raised" | "selected" | "ai";

const PLATE_VARIANT: Record<PlateVariant, string> = {
  default: "plate",
  inset: "rounded-md border border-line bg-bg",
  quiet: "rounded-md border border-line bg-transparent",
  raised: "plate shadow-raised",
  selected: "plate border-accent bg-wash-selected",
  /* The ground behind anything Gnostiri authored. */
  ai: "ai-surface",
};

export function Plate({
  children,
  className,
  variant = "default",
  interactive = false,
  ...rest
}: { variant?: PlateVariant; interactive?: boolean } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn(PLATE_VARIANT[variant], interactive && "plate-interactive", className)} {...rest}>
      {children}
    </div>
  );
}

/** A plate that is a link. The whole plate is one target, with one focus ring. */
export function PlateLink({
  to,
  children,
  className,
  ...rest
}: { to: string; children: ReactNode } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <Link to={to} className={cn("plate plate-interactive block", className)} {...rest}>
      {children}
    </Link>
  );
}

/* ── Badge ──────────────────────────────────────────────────────────────── */

export type Tone = "neutral" | "accent" | "gold" | "success" | "warning" | "danger" | "info";

const TONE: Record<Tone, string> = {
  neutral: "border-line bg-surface-2 text-muted",
  accent: "border-accent/30 bg-accent/15 text-accent-text",
  gold: "border-gold/30 bg-gold/15 text-gold-text",
  success: "border-success/30 bg-success/15 text-success-text",
  warning: "border-warning/30 bg-warning/15 text-warning-text",
  danger: "border-danger/30 bg-danger/15 text-danger-text",
  info: "border-info/30 bg-info/15 text-info-text",
};

export function Badge({
  tone = "neutral",
  children,
  className,
  dot = false,
  icon: Icon,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
  dot?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-caption font-medium leading-5",
        TONE[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
      {children}
    </span>
  );
}

/* ── Progress ────────────────────────────────────────────────────────────────
   A hairline, a filled run and a node at the current position, with an
   optional gold tick where a target sits. It is a progressbar for assistive
   technology, or hidden when a nearby label already says the same thing.        */

export function Progress({
  value,
  target,
  color = "rgb(var(--accent))",
  size = "md",
  label,
  className,
}: {
  /** 0–100. */
  value: number;
  target?: number;
  color?: string;
  size?: "sm" | "md";
  /** Accessible name. Omit when the value is already stated in text nearby. */
  label?: string;
  className?: string;
}) {
  const v = clamp(value / 100) * 100;
  const t = target === undefined ? undefined : clamp(target / 100) * 100;
  return (
    <div
      className={cn("relative w-full", size === "sm" ? "h-1.5" : "h-2", className)}
      role={label ? "progressbar" : undefined}
      aria-valuenow={label ? Math.round(value) : undefined}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <div className="absolute inset-0 rounded-full bg-line/70" />
      <div
        className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-slow ease-emphasized"
        style={{ width: `${v}%`, background: color }}
      />
      <span
        className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-surface transition-[left] duration-slow ease-emphasized"
        style={{ left: `${v}%`, borderColor: color }}
      />
      {t !== undefined && (
        <span
          className="absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold"
          style={{ left: `${t}%` }}
        />
      )}
    </div>
  );
}

/* ── Ring and Sparkline ─────────────────────────────────────────────────── */

export function Ring({
  value,
  size = 64,
  stroke = 6,
  color = "rgb(var(--accent))",
  label,
  children,
  className,
}: {
  /** 0–1. */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  label: string;
  children?: ReactNode;
  className?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--border))" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamp(value))}
          className="transition-[stroke-dashoffset] duration-base ease-standard"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

export function Sparkline({
  values,
  width = 120,
  height = 36,
  color = "rgb(var(--accent))",
  label,
  className,
}: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
  label: string;
  className?: string;
}) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const pad = 4;
  const pts = values.map((v, i) => [
    pad + (i / (values.length - 1)) * (width - pad * 2),
    height - pad - ((v - min) / span) * (height - pad * 2),
  ]);
  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className={className} aria-hidden={undefined}>
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill={color} />
    </svg>
  );
}

/* ── Countdown ──────────────────────────────────────────────────────────────
   Ticks once a second. Screen readers are not read every tick: the remaining
   time is announced only at the thresholds the caller lists.                    */

export function Countdown({
  seconds,
  onDone,
  announceAt = [300, 60],
  className,
}: {
  seconds: number;
  onDone?: () => void;
  announceAt?: number[];
  className?: string;
}) {
  const [left, setLeft] = useState(seconds);
  const done = useRef(onDone);
  done.current = onDone;
  const marks = useRef(announceAt);
  marks.current = announceAt;

  useEffect(() => {
    setLeft(seconds);
    let finished = false;
    const id = window.setInterval(() => {
      setLeft((prev) => {
        const next = prev - 1;
        if (marks.current.includes(next)) announce(`${fmtClock(next)} remaining`);
        if (next <= 0 && !finished) {
          finished = true;
          window.setTimeout(() => done.current?.(), 0);
        }
        return Math.max(0, next);
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [seconds]);

  return (
    <span className={cn("font-mono tabular", className)} aria-label={`${fmtClock(left)} remaining`}>
      {fmtClock(left)}
    </span>
  );
}

/* ── Avatar ─────────────────────────────────────────────────────────────── */

const AVATAR_SIZE = { sm: "h-6 w-6 text-[11px]", md: "h-8 w-8 text-caption", lg: "h-11 w-11 text-body" };

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: keyof typeof AVATAR_SIZE;
  className?: string;
}) {
  const tone = avatarTone(name);
  return (
    <span
      className={cn(
        "inline-grid shrink-0 select-none place-items-center rounded-full font-semibold uppercase ring-1 ring-inset ring-line",
        AVATAR_SIZE[size],
        className,
      )}
      style={{ background: `rgb(var(--subj-${tone}) / 0.16)`, color: `rgb(var(--subj-${tone}))` }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function AvatarGroup({ names, max = 4 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <div className="flex items-center">
      {shown.map((n) => (
        <Avatar key={n} name={n} size="sm" className="-ml-1.5 ring-2 ring-surface first:ml-0" />
      ))}
      {rest > 0 && (
        <span className="-ml-1.5 grid h-6 w-6 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-muted ring-2 ring-surface" aria-hidden>
          +{rest}
        </span>
      )}
      <VisuallyHidden>{`${names.length} members`}</VisuallyHidden>
    </div>
  );
}

/* ── Text helpers ───────────────────────────────────────────────────────── */

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("eyebrow", className)}>{children}</p>;
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-xs border border-line bg-surface-2 px-1 font-mono text-[11px] font-medium text-muted",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-6 @tablet:mb-8", className)}>
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <div className="flex flex-col gap-4 @tablet:flex-row @tablet:items-end @tablet:justify-between">
        <div className="min-w-0">
          <h1 className="text-display-lg text-ink">{title}</h1>
          {description && <p className="mt-2 max-w-measure text-body text-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function SectionHeader({
  title,
  description,
  action,
  id,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 id={id} className="text-title text-ink">
          {title}
        </h2>
        {description && <p className="mt-0.5 text-body-sm text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** A labelled number with an optional change. Used inside a sentence of context, never as a tile. */
export function Metric({
  label,
  value,
  delta,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  delta?: string;
  tone?: Tone;
}) {
  return (
    <div>
      <p className="eyebrow">{label}</p>
      <p className="mt-1 flex items-baseline gap-2">
        <span className="font-mono text-mono-lg font-medium text-ink">{value}</span>
        {delta && <span className={cn("text-caption font-medium", tone === "success" ? "text-success-text" : tone === "danger" ? "text-danger-text" : "text-muted")}>{delta}</span>}
      </p>
    </div>
  );
}

/* ── Loading, empty and error ───────────────────────────────────────────── */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-shimmer rounded-xs bg-surface-2", className)} aria-hidden />;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-md border border-dashed border-line px-6 py-12 text-center", className)}>
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-surface-2 text-muted">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <h3 className="text-title text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-body-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "We could not load this",
  description,
  action,
  className,
}: {
  title?: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("flex flex-col items-center justify-center rounded-md border border-danger/30 bg-danger/5 px-6 py-12 text-center", className)}>
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-danger/15 text-danger-text">
        <CircleAlert className="h-5 w-5" aria-hidden />
      </span>
      <h3 className="text-title text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-body-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ── Chip ───────────────────────────────────────────────────────────────────
   A filter or a choice that toggles. A chip is a button with aria-pressed, so
   it is one tab stop and announces its own state.                              */

export function Chip({
  pressed = false,
  onClick,
  children,
  icon: Icon,
  count,
  className,
}: {
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
  icon?: LucideIcon;
  count?: number;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-full border px-3 text-left text-body-sm transition-colors duration-fast @laptop:min-h-[34px]",
        pressed
          ? "border-accent bg-wash-selected font-medium text-ink"
          : "border-line bg-surface-2 text-muted hover:border-line-strong hover:text-ink",
        className,
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />}
      {children}
      {count !== undefined && <span className="shrink-0 font-mono text-[11px] text-subtle">{count}</span>}
    </button>
  );
}

/* ── Meter ──────────────────────────────────────────────────────────────────
   A coarse confidence reading: three steps and a word. It is never colour
   alone, and it never shows a number the model cannot calibrate.               */

export type Level = "low" | "medium" | "high";

const LEVEL_TEXT: Record<Level, string> = { low: "Low", medium: "Medium", high: "High" };
const LEVEL_BARS: Record<Level, number> = { low: 1, medium: 2, high: 3 };

export function Meter({ level, label, className }: { level: Level; label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)} role="img" aria-label={`${label}: ${LEVEL_TEXT[level]}`}>
      <span className="flex items-end gap-0.5" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "w-1 rounded-full",
              i === 1 ? "h-1.5" : i === 2 ? "h-2.5" : "h-3.5",
              i <= LEVEL_BARS[level] ? "bg-current" : "bg-line-strong/40",
            )}
          />
        ))}
      </span>
      <span className="text-caption text-muted">{LEVEL_TEXT[level]}</span>
    </span>
  );
}

/* ── Input (shared with controls.tsx) ───────────────────────────────────── */

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...rest }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          "h-control-md min-h-[44px] w-full rounded-sm border border-line-input bg-surface-2 px-3.5 text-body text-ink placeholder:text-placeholder transition-colors duration-fast focus:border-accent disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...rest}
      />
    );
  },
);
