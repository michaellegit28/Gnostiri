"use client";

import { useId, useState } from "react";

/**
 * A password input with a show/hide toggle.
 *
 * Why this exists as its own component: a password typed on a phone keyboard
 * is wrong often enough that a reveal toggle is not a nicety — without one,
 * every typo becomes a failed sign-in and the user never learns which of the
 * two fields was wrong. Supabase's own guidance is to allow reveal.
 *
 * Accessibility: the toggle is a real button with aria-pressed state and a
 * label that changes with it, so a screen reader announces "Show password" /
 * "Hide password" rather than an unlabelled icon. It sits inside the field's
 * 12-unit box, so the touch target stays a full 48px.
 */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete = "current-password",
  minLength,
  hint,
  required = true,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  minLength?: number;
  hint?: string;
  required?: boolean;
}) {
  const reactId = useId();
  const inputId = id || reactId;
  const [shown, setShown] = useState(false);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={inputId} className="block text-sm">
          {label}
        </label>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </div>
      <div className="relative mt-2">
        <input
          id={inputId}
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="gn-motion min-h-12 w-full rounded-lg border border-line bg-bg px-3 pr-12 text-slate-100 transition-colors focus:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-controls={inputId}
          aria-label={shown ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="gn-motion absolute right-1 top-1 flex h-10 min-h-10 w-10 items-center justify-center rounded-md text-slate-400 transition-colors hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {shown ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    </div>
  );
}

function EyeIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-2.4 3.2M6.3 7.9A16.4 16.4 0 0 0 2.5 12S6 18 12 18c1 0 1.9-.2 2.7-.5" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}