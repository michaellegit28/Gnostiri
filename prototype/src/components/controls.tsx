import {
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { Check, ChevronDown, Search, X, type LucideIcon } from "lucide-react";
import { cn } from "../lib/utils";
import { Input } from "./ui";

/* ─────────────────────────────────────────────────────────────────────────────
   CONTROLS
   Every control is at least 44px tall on phone and tablet (the division's
   temper size on a laptop), has a visible label or an accessible name, and
   keeps the global focus ring.
   ──────────────────────────────────────────────────────────────────────────── */

/* ── Text ───────────────────────────────────────────────────────────────── */

export function TextField({
  label,
  hint,
  error,
  id: idProp,
  ...inputProps
}: {
  label: string;
  hint?: string;
  error?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const id = idProp ?? auto;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-body-sm font-medium text-ink">
        {label}
      </label>
      <Input id={id} aria-describedby={describedBy} aria-invalid={error ? true : undefined} {...inputProps} />
      {error ? (
        <p id={`${id}-error`} className="text-caption text-danger-text">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-caption text-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "Search",
  label,
  className,
  autoFocus,
  onKeyDown,
  inputRef,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
  autoFocus?: boolean;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const id = useId();
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" aria-hidden />
      <input
        id={id}
        ref={inputRef}
        type="text"
        role="searchbox"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        autoFocus={autoFocus}
        autoComplete="off"
        className="h-control-md min-h-[44px] w-full rounded-sm border border-line-input bg-surface-2 pl-10 pr-11 text-body text-ink placeholder:text-placeholder transition-colors duration-fast focus:border-accent @laptop:pr-10"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-xs text-muted hover:bg-wash-hover hover:text-ink @laptop:h-9 @laptop:w-9"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
  hideLabel = false,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  hideLabel?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-body-sm font-medium text-ink"}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-control-md min-h-[44px] w-full appearance-none rounded-sm border border-line-input bg-surface-2 pl-3.5 pr-9 text-body text-ink transition-colors duration-fast focus:border-accent"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
      </div>
    </div>
  );
}

export function Textarea({
  label,
  hint,
  error,
  id: idProp,
  className,
  ...rest
}: {
  label: string;
  hint?: string;
  error?: string;
} & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const id = idProp ?? auto;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-body-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        id={id}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className={cn(
          "w-full rounded-sm border border-line-input bg-surface-2 px-3.5 py-2.5 text-body leading-6 text-ink placeholder:text-placeholder transition-colors duration-fast focus:border-accent disabled:opacity-50",
          className,
        )}
        {...rest}
      />
      {error ? (
        <p id={`${id}-error`} className="text-caption text-danger-text">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-caption text-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/* ── Switch and Checkbox ────────────────────────────────────────────────── */

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const descId = `${id}-desc`;
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="text-body text-ink">
          {label}
        </label>
        {description && (
          <p id={descId} className="mt-0.5 text-body-sm text-muted">
            {description}
          </p>
        )}
      </div>
      {/* The hit area is 44px; the track drawn inside it is 28px. */}
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? descId : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="grid min-h-[44px] min-w-[44px] shrink-0 place-items-start rounded-full disabled:opacity-50"
      >
        <span
          className={cn(
            "relative mt-0.5 h-7 w-12 rounded-full border transition-colors duration-fast ease-standard",
            checked ? "border-accent bg-accent" : "border-line-input bg-surface-2",
          )}
          aria-hidden
        >
          <span
            className={cn(
              "absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-[left] duration-fast ease-standard",
              checked ? "left-[calc(100%-1.375rem)] bg-accent-on" : "left-0.5 bg-muted",
            )}
          />
        </span>
      </button>
    </div>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <span className="relative mt-0.5 grid h-5 w-5 shrink-0 place-items-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer h-5 w-5 appearance-none rounded-xs border border-line-input bg-surface-2 transition-colors duration-fast checked:border-accent checked:bg-accent disabled:opacity-50"
        />
        <Check
          className="pointer-events-none absolute h-3.5 w-3.5 text-accent-on opacity-0 transition-opacity duration-micro peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden
        />
      </span>
      <label htmlFor={id} className="text-body text-ink">
        {label}
        {description && <span className="block text-body-sm text-muted">{description}</span>}
      </label>
    </div>
  );
}

/* ── Tabs ───────────────────────────────────────────────────────────────────
   The ARIA tabs pattern: one tab stop for the row, arrow keys move between
   tabs, Home and End jump to the ends, and the panel is focusable so a keyboard
   reader can scroll it.                                                           */

export type TabItem = { id: string; label: string; count?: number; icon?: LucideIcon };

export function Tabs({
  items,
  value,
  onChange,
  label,
  className,
  prefix = "",
}: {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  className?: string;
  /** Keeps ids unique when the same panes are listed by two tab lists. */
  prefix?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = items.length - 1;
    let next = index;
    if (e.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (e.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else return;
    e.preventDefault();
    onChange(items[next].id);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={cn("flex flex-wrap gap-x-1 border-b border-line", className)}>
      {items.map((item, i) => {
        const active = item.id === value;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${prefix}tab-${item.id}`}
            aria-selected={active}
            aria-controls={`${prefix}panel-${item.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "relative -mb-px flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-body-sm font-medium transition-colors duration-fast",
              active ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {Icon && <Icon className="h-4 w-4" aria-hidden />}
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 font-mono text-[11px] leading-none",
                  active ? "bg-accent/20 text-accent-text" : "bg-surface-2 text-subtle",
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ id, children, className, prefix = "" }: { id: string; children: ReactNode; className?: string; prefix?: string }) {
  return (
    <div
      role="tabpanel"
      id={`${prefix}panel-${id}`}
      aria-labelledby={`${prefix}tab-${id}`}
      tabIndex={0}
      className={cn("focus-visible:outline-offset-[-2px]", className)}
    >
      {children}
    </div>
  );
}

/* ── Segmented: a radio group that looks like one control ───────────────── */

export function Segmented<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: { value: T; label: string; icon?: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = items.length - 1;
    let next = index;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = index === last ? 0 : index + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = index === 0 ? last : index - 1;
    else return;
    e.preventDefault();
    onChange(items[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex max-w-full gap-1 overflow-x-auto rounded-sm border border-line bg-surface-2 p-1", className)}
    >
      {items.map((item, i) => {
        const active = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xs px-3 text-body-sm font-medium transition-colors duration-fast @laptop:min-h-[36px]",
              active ? "border border-line bg-surface text-ink shadow-sm" : "border border-transparent text-muted hover:text-ink",
            )}
          >
            {Icon && <Icon className="h-4 w-4" aria-hidden />}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
