import { createClient } from "@/lib/supabase/client";

// Client-side auth actions for Supabase Auth (Google OAuth + email/password).
// Google uses the full-page redirect flow (no popup): works on Android,
// in in-app browsers, and whenever popups are blocked.

function redirectBase(): string {
  const configured = process.env.NEXT_PUBLIC_AUTH_REDIRECT_BASE_URL;
  if (configured && typeof window !== "undefined") {
    try {
      const url = new URL(configured);
      // Only trust the configured base on its own origin; preview and
      // localhost deployments redirect back to themselves (URLs are
      // allowlisted in the Supabase dashboard).
      if (url.host === window.location.host) return window.location.origin;
    } catch {
      // fall through to the live origin
    }
  }
  return typeof window === "undefined" ? "" : window.location.origin;
}

export function signInWithGoogle(next = "/highschool"): Promise<void> {
  const callback = `${redirectBase()}/auth/callback${
    next && next !== "/highschool" ? `?next=${encodeURIComponent(next)}` : ""
  }`;
  return createClient()
    .auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback },
    })
    .then(() => undefined);
}

export const signInWithEmail = (email: string, password: string) =>
  createClient().auth.signInWithPassword({ email, password });

export const signUpWithEmail = (email: string, password: string) =>
  createClient().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${redirectBase()}/auth/callback` },
  });

export const signOut = () => createClient().auth.signOut();

/**
 * Ask Supabase to email a password-reset link.
 *
 * The email template must build the link as
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery
 * so it lands on the route that exchanges the token for a session (see
 * src/app/auth/confirm/route.ts). `redirectTo` only fills {{ .RedirectTo }}.
 *
 * Always resolves — a missing account is NOT reported back to the browser, so
 * this form cannot be used to discover which emails are registered.
 */
export const requestPasswordReset = (email: string) =>
  createClient().auth.resetPasswordForEmail(email, {
    redirectTo: `${redirectBase()}/auth/update-password`,
  });

/**
 * Set a new password. Requires an established recovery session, which
 * /auth/confirm has already minted from the emailed token_hash.
 */
export const updatePassword = (password: string) =>
  createClient().auth.updateUser({ password });

/**
 * Supabase returns raw, technical messages ("For security purposes, you can
 * only request this after 54 seconds") that leak internals and read like a
 * stack trace to a student on a phone. Map the ones a user can act on; keep
 * the rest but never let a raw error become the whole experience.
 */
export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) {
    return "That email and password don't match. Check both and try again.";
  }
  if (m.includes("email not confirmed")) {
    return "Confirm your email first — check your inbox for the link we sent.";
  }
  if (m.includes("user already registered")) {
    return "An account already exists for this email. Sign in instead.";
  }
  if (m.includes("password should") || m.includes("password should be at least")) {
    return "Passwords need at least 6 characters.";
  }
  if (m.includes("rate limit") || m.includes("for security purposes")) {
    return "Too many attempts just now. Wait a minute, then try again.";
  }
  if (m.includes("failed to fetch") || m.includes("network")) {
    return "We couldn't reach the server. Check your connection and try again.";
  }
  return message;
}