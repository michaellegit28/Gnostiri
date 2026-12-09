"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { signInWithEmail, signInWithGoogle, signUpWithEmail, friendlyAuthError } from "@/lib/auth";
import { GnostiriLogo } from "@/components/logo/GnostiriLogo";
import { PasswordField } from "@/components/auth/PasswordField";
import { useQueryParam } from "@/lib/query-param";
import { GOOGLE_G_BLUE, GOOGLE_G_GREEN, GOOGLE_G_RED, GOOGLE_G_YELLOW } from "@/components/brand/Logo";

/**
 * Brand-accurate Google "G" — mark only, no text (Google Sign-In rules).
 * Google's own palette is trademark-locked, so it is never themed: the four
 * values are the documented brand constants, alongside the Gnostiri mark's.
 */
function GoogleIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill={GOOGLE_G_BLUE}
        d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
      />
      <path
        fill={GOOGLE_G_GREEN}
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.032-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
      />
      <path
        fill={GOOGLE_G_YELLOW}
        d="M3.988 10.71a5.386 5.386 0 0 1 0-3.42V4.957H.957a8.997 8.997 0 0 0 0 8.084l3.031-2.33Z"
      />
      <path
        fill={GOOGLE_G_RED}
        d="M9 3.58c1.321 0 2.508.454 3.44 1.321l2.582-2.582C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.957L3.988 7.29C4.692 5.163 6.656 3.58 9 3.58Z"
      />
    </svg>
  );
}

const COUNTRIES = [
  ["NG", "Nigeria"],
  ["GH", "Ghana"],
  ["KE", "Kenya"],
  ["IN", "India"],
  ["PK", "Pakistan"],
  ["GB", "United Kingdom"],
  ["US", "United States"],
  ["EU", "Europe"],
] as const;

/**
 * Codes that arrive on the URL rather than from a form submit — an expired
 * reset link, a failed OAuth exchange. Each needs a sentence a person can act
 * on, not a raw code.
 */
const LINK_ERRORS: Record<string, string> = {
  link_expired: "That reset link has expired. Request a new one below.",
  link_invalid: "That link wasn't valid. Request a new one below.",
  auth_failed: "Sign-in didn't complete. Try again, or use your email and password.",
};

export default function LoginPage() {
  // Read after mount — see lib/query-param. The form must be in the server
  // HTML, not behind a loading shell.
  const errorCode = useQueryParam("error");
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState("NG");
  const [error, setError] = useState(() => (errorCode ? LINK_ERRORS[errorCode] ?? "" : ""));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [accepted, setAccepted] = useState(false);

  // Supabase Auth: the session lives in cookies written by the client SDK.
  // The app's Prisma User row is created lazily on the first server render.
  async function afterAuth(saveCountry = false) {
    if (saveCountry) {
      await fetch("/api/auth/country", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ country }),
      });
    }
    window.location.assign("/highschool");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "signup") {
        const { data, error } = await signUpWithEmail(email, password);
        if (error) throw error;
        // Email confirmation enabled in Supabase: no session until confirmed.
        if (!data.session) {
          setNotice("Check your inbox to confirm your account, then sign in.");
          return;
        }
        await afterAuth(true);
      } else {
        const { error } = await signInWithEmail(email, password);
        if (error) throw error;
        await afterAuth(false);
      }
    } catch (e) {
      setError(friendlyAuthError(e instanceof Error ? e.message : "Could not authenticate"));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError("");
    setBusy(true);
    try {
      // Full-page redirect to Google, then back through /auth/callback.
      await signInWithGoogle();
    } catch (e) {
      setBusy(false);
      setError(friendlyAuthError(e instanceof Error ? e.message : "Could not authenticate"));
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-transparent text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(1200px 600px at 12% 8%, rgba(245,158,11,0.13), transparent 58%), radial-gradient(900px 500px at 88% 90%, rgba(59,130,246,0.12), transparent 55%)",
        }}
      />
      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl lg:grid-cols-[1.05fr_1fr]">
        {/* Brand panel — the product's reason to exist, shown beside the task */}
        {/* bgDeep (not a hardcoded hex): in light themes --text is dark ink, so a
            fixed dark panel would put dark-on-dark copy at 1.3:1. Token panel
            keeps text-slate-100 (--text) legible in all 6 themes. */}
        <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line/60 bg-bgDeep/80 p-10 lg:flex xl:p-14">
          <GnostiriLogo
            markClassName="h-10 w-10 text-gold"
            wordClassName="font-serif text-2xl font-bold text-gold"
          />
          <div className="max-w-md">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-electric-text">Study that compounds</p>
            <h2 className="mt-4 font-serif text-4xl font-bold leading-[1.15] text-slate-100 xl:text-5xl">
              Walk in underprepared.<br />Walk out board-ready.
            </h2>
            <p className="mt-5 text-base leading-7 text-slate-300">
              Past papers, timed drills, an AI tutor that explains the why — and a plan that re-plans itself around the gaps you actually have.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-3">
                <CheckIcon />
                <span>2,800 JAMB questions across 16 subjects, linked to the syllabus</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckIcon />
                <span>Full 180-minute CBT simulations, marked and broken down per topic</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckIcon />
                <span>Your progress syncs across every device you sign in on</span>
              </li>
            </ul>
          </div>
          <p className="text-xs text-slate-500">GSE &middot; JAMB &middot; WAEC — study companion, not the exam body.</p>
        </aside>

        <section className="flex items-center justify-center p-6 sm:p-10">
          <div className="gn-shadow w-full max-w-md space-y-6 rounded-2xl border border-line bg-surface p-7">
            <Link href="/" className="gn-motion inline-flex min-h-[44px] items-center rounded text-sm text-slate-400 transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              &#8592; Home
            </Link>

            <GnostiriLogo
              markClassName="h-8 w-8 text-gold lg:hidden"
              wordClassName="font-serif text-xl font-bold text-gold lg:hidden"
            />

        <div>
          <h1 className="font-serif text-3xl font-bold text-slate-100">
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-muted">
            Your progress syncs across every device you sign in on.
          </p>
        </div>

        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <label className="block text-sm">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 min-h-12 w-full rounded-lg border border-line bg-bg px-3 focus:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </label>
          <PasswordField
            id="password"
            label="Password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={6}
            value={password}
            onChange={setPassword}
          />

          {mode === "signin" && (
            <div className="flex justify-end">
              <Link
                href="/login/forgot"
                className="gn-motion rounded text-xs text-slate-400 transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Forgot your password?
              </Link>
            </div>
          )}
          {mode === "signup" && (
            <label className="block text-sm">
              Country
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-2 min-h-12 w-full rounded-lg border border-line bg-bg px-3 focus:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {COUNTRIES.map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {mode === "signup" && (
            <label className="flex items-start gap-3 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="gn-motion gn-hit-44 mt-0.5 h-5 w-5 shrink-0 rounded border-line bg-bg accent-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <span>
                I agree to the{" "}
                <Link href="/terms" className="gn-hit-44 underline underline-offset-2 transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="gn-hit-44 underline underline-offset-2 transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  Privacy Policy
                </Link>
                , including how Gnostiri stores my study progress.
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={busy || (mode === "signup" && !accepted)}
            aria-busy={busy}
            className="gn-motion min-h-12 w-full rounded-lg bg-primary font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Please wait" : mode === "signup" ? "Sign up" : "Sign in"}
          </button>
        </form>

        {process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" && (
          <>
            <div className="flex items-center gap-3 text-xs uppercase tracking-label text-muted">
              <span className="h-px flex-1 bg-line" />
              or
              <span className="h-px flex-1 bg-line" />
            </div>

            <button
              type="button"
              onClick={() => void google()}
              disabled={busy}
              aria-busy={busy}
              className="gn-motion flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-line bg-bg font-semibold text-slate-200 transition-colors hover:border-primary hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <GoogleIcon />
              Continue with Google
            </button>
          </>
        )}

        {notice && (
          <p role="status" className="text-sm text-teal-300">
            {notice}
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        )}

        <p className="text-sm text-slate-400">
          {mode === "signup" ? "Already registered?" : "New to Gnostiri?"}{" "}
          <button
            type="button"
            onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
            className="gn-motion inline-flex min-h-[44px] items-center rounded font-semibold text-slate-400 underline transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {mode === "signup" ? "Sign in" : "Create an account"}
          </button>
          </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function CheckIcon() {
  return (
    <svg
      className="mt-0.5 h-5 w-5 shrink-0 text-teal-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
