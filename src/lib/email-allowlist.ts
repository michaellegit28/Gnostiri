// One parser for every comma-separated email allowlist.
//
// ADMIN_EMAILS and PREMIUM_EMAILS both mean "these addresses are allowed".
// Parsing them in two places is how they drift — different trimming, different
// case rules, one stripping quotes and the other not. This is the one place.

export function parseEmailAllowlist(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((entry) => entry.trim().replace(/^["']|["']$/g, "").trim().toLowerCase())
    .filter(Boolean);
}