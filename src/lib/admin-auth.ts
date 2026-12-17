import { getCurrentUser } from "@/lib/server-auth";
import { parseEmailAllowlist } from "@/lib/email-allowlist";
import { recordAdminDenial } from "./admin-access-audit";

/**
 * Phase 3 admin gate — REUSES existing Supabase session auth (getCurrentUser).
 * No new auth system: allowlist via ADMIN_EMAILS env (comma-separated).
 * Deviation noted: repo had no admin middleware; this wraps existing auth.
 */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) return { user: null, authorized: false, reason: "Authentication required" as const };
  const allowlist = parseEmailAllowlist(process.env.ADMIN_EMAILS);
  if (allowlist.length === 0) {
    await recordAdminDenial({ user, reason: "Admin access is not configured" });
    return { user, authorized: false, reason: "Admin access is not configured" as const };
  }
  if (!user.email || !allowlist.includes(user.email.toLowerCase())) {
    await recordAdminDenial({ user, reason: "Not an admin" });
    return { user, authorized: false, reason: "Not an admin" as const };
  }
  return { user, authorized: true, reason: "allowlisted" as const };
}

export function daysSince(date: Date): number {
  return Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
}
