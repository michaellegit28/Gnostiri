import { timingSafeEqual } from "node:crypto";

/**
 * Ops secret bearer parsing and comparison.
 *
 * Deliberately dependency-free so it can be unit-tested without booting
 * Supabase, Prisma or Next. The secret is a bearer credential: it travels in
 * `Authorization: Bearer …` or `x-revalidate-secret`, never in a URL, because
 * URLs end up in logs, browser history and Referer headers.
 */

type SecretCarrier = {
  headers: { get(name: string): string | null };
};

/** The secret as the caller supplied it in a header, or null. */
function secretFromHeaders(req: SecretCarrier): string | null {
  const authorization = req.headers.get("authorization");
  if (authorization) {
    const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
    if (match) return match[1].trim();
  }
  const header = req.headers.get("x-revalidate-secret") ?? req.headers.get("x-ops-secret");
  return header ? header.trim() : null;
}

function safeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function hasOpsSecret(req: SecretCarrier): boolean {
  const expected = process.env.REVALIDATE_SECRET;
  const supplied = secretFromHeaders(req);
  if (!expected || !supplied) return false;
  return safeEquals(supplied, expected);
}