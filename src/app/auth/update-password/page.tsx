"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { updatePassword, friendlyAuthError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { GnostiriLogo } from "@/components/logo/GnostiriLogo";
import { PasswordField } from "@/components/auth/PasswordField";

/**
 * Set a new password after clicking the emailed recovery link.
 *
 * /auth/confirm has already exchanged the emailed token_hash for a session, so
 * by the time the user lands here there IS a signed-in session — the recovery
 * one. If it is missing (link expired, opened twice, or a direct visit), this
 * page says so plainly instead of failing on submit with a cryptic error.
 */
export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let live = true;
    void createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (!live) return;
        if (!data.user) setError("This reset link has expired. Request a new one.");
      })
      .finally(() => {
        if (live) setChecking(false);
      });
    return () => {
      live = false;
    };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    // Catch a mismatch here rather than letting the server reject a password
    // the user never meant to type.
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    if (password.length < 6) {
      setError("Passwords need at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await updatePassword(password);
      if (error) throw error;
      // Signed in with the new credential — send them into the app.
      router.replace("/highschool");
    } catch (e) {
      setError(friendlyAuthError(e instanceof Error ? e.message : "Could not update your password"));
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
          <h1 className="font-serif text-3xl font-bold text-slate-100">Choose a new password</h1>
          <p className="mt-2 text-sm text-muted">
            Pick something you haven&rsquo;t used here before. You&rsquo;ll stay signed in on this device.
          </p>
        </div>

        {checking ? (
          <p className="text-sm text-muted" role="status">
            Checking your reset link&hellip;
          </p>
        ) : error && !busy && !password && !confirm ? (
          <div className="space-y-4">
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
            <Link
              href="/login/forgot"
              className="gn-motion inline-flex min-h-12 items-center rounded-lg bg-primary px-4 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Request a new link
            </Link>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate={false}>
            <PasswordField
              id="new-password"
              label="New password"
              autoComplete="new-password"
              minLength={6}
              value={password}
              onChange={setPassword}
            />
            <PasswordField
              id="confirm-password"
              label="Confirm new password"
              autoComplete="new-password"
              minLength={6}
              value={confirm}
              onChange={setConfirm}
            />
            <button
              type="submit"
              disabled={busy}
              aria-busy={busy}
              className="gn-motion min-h-12 w-full rounded-lg bg-primary font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Saving" : "Save new password"}
            </button>
          </form>
        )}

        {error && password && (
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