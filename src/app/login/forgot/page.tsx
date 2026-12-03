"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { requestPasswordReset, friendlyAuthError } from "@/lib/auth";
import { GnostiriLogo } from "@/components/logo/GnostiriLogo";

/**
 * Ask for a password-reset link.
 *
 * The confirmation is deliberately identical whether or not the address is
 * registered: if we said "no account found", anyone could use this form to
 * discover which emails have signed up. That is an account-enumeration leak,
 * and it is the reason the send is always reported as done.
 */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { error } = await requestPasswordReset(email);
      // Rate-limit replies are real signals the user needs to hear.
      if (error) throw error;
      setSent(true);
    } catch (e) {
      setError(friendlyAuthError(e instanceof Error ? e.message : "Could not send the link"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-transparent p-6 text-slate-100">
      <div className="gn-shadow mx-auto mt-10 max-w-md space-y-6 rounded-2xl border border-line bg-surface p-7">
        <Link href="/" className="gn-motion rounded text-sm text-slate-400 transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          &#8592; Home
        </Link>

        <GnostiriLogo
          markClassName="w-8 h-8 text-gold"
          wordClassName="font-serif text-xl font-bold text-gold"
        />

        <div>
          <h1 className="font-serif text-3xl font-bold text-slate-100">Reset your password</h1>
          <p className="mt-2 text-sm text-muted">
            {sent
              ? "If that address has an account, a reset link is on its way."
              : "Tell us the email you signed up with and we'll send you a link to choose a new password."}
          </p>
        </div>

        {sent ? (
          <div className="space-y-4" role="status">
            <div className="rounded-lg border border-line bg-bg p-4 text-sm text-slate-300">
              <p className="font-semibold text-slate-100">Check your inbox</p>
              <p className="mt-1 text-muted">
                The link works once and expires. If it doesn&rsquo;t arrive in a few minutes, look in spam —
                and make sure you&rsquo;re using the address you registered with.
              </p>
            </div>
            <Link
              href="/login"
              className="gn-motion inline-flex min-h-12 items-center rounded-lg bg-primary px-4 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="space-y-4">
            <label className="block text-sm">
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 min-h-12 w-full rounded-lg border border-line bg-bg px-3 text-slate-100 transition-colors focus:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              aria-busy={busy}
              className="gn-motion min-h-12 w-full rounded-lg bg-primary font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Sending" : "Send reset link"}
            </button>
          </form>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        )}

        <p className="text-sm text-slate-400">
          Remembered it?{" "}
          <Link
            href="/login"
            className="gn-motion rounded font-semibold underline transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}