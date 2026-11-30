// PREVIEW SWITCHES — re-wired 2026-10-11: sign-in and premium are live again.
// Flip either back to `true` to re-open anonymous preview access.

// While true, pages that normally require sign-in render for anonymous
// visitors (currently the university course quiz page).
export const OPEN_PREVIEW = false;

// While true, university content is NOT premium-gated: hasPremiumAccess()
// returns true for everyone, opening all lessons, quizzes, tutor access,
// and adaptive plans without a subscription.
export const UNIVERSITY_OPEN = false;

// 1st-launch token gate. While true, the whole site sits behind the launch
// screen: only token holders (and the allowlisted auth/launch routes) pass.
// LAUNCH_ENDS_AT (ISO string) auto-opens the site when it passes — set both
// together on launch day. Caps: 220 tokens total, max 20 benefactor tier.
export const LAUNCH_GATE = false;
export const LAUNCH_ENDS_AT: string | null = null;
export const LAUNCH_MAX_TOKENS = 220;
export const LAUNCH_MAX_BENEFACTORS = 20;

// ── Premium access during the pre-payments period ───────────────────────────
// Payments are not wired yet (owner directive), so a "free" plan would gate
// features nobody can buy. Two honest switches:

// 1. THEMES_ALL_FREE — every palette (including the premium set) is selectable
//    by everyone. Flip to "false" when payments land and the premium grouping
//    should mean something again.
export const THEMES_ALL_FREE = process.env.THEMES_ALL_FREE !== "false";

// 2. PREMIUM_EMAILS — an allowlist (comma-separated, like ADMIN_EMAILS) of
//    addresses that keep full premium access for testing/owner use. The
//    address is compared case-insensitively; nothing about the allowance is
//    user-visible beyond the features simply working.
const PREMIUM_EMAIL_RAW = (process.env.PREMIUM_EMAILS ?? "").trim();
export const PREMIUM_EMAILS = PREMIUM_EMAIL_RAW
  ? PREMIUM_EMAIL_RAW.split(",").map((email) => email.trim().toLowerCase()).filter(Boolean)
  : [];

/** True when an email is on the premium allowlist. */
export function isPremiumEmail(email: string | null | undefined): boolean {
  if (!email || PREMIUM_EMAILS.length === 0) return false;
  return PREMIUM_EMAILS.includes(email.trim().toLowerCase());
}
