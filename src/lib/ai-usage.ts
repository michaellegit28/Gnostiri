/**
 * AI-lane usage metering — daily, per user, per bucket.
 *
 * AI calls cost money, so every generative AI-lane endpoint passes through
 * here before it calls a model. The counter is Upstash Redis (the same store
 * the tutor limiter uses); when it is not configured the limiter FAILS OPEN,
 * exactly like the middleware pattern — an unconfigured deployment must not
 * break the feature, and the caps still apply wherever Redis is configured.
 */

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Read the count for a bucket (0 when unconfigured or unset). */
export async function getDailyCount(userId: string, bucket: string): Promise<number> {
  if (!url || !token) return 0;
  try {
    const res = await fetch(`${url}/get/${encodeURIComponent(`ai:${bucket}:${userId}:${todayKey()}`)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return 0;
    const data = (await res.json()) as { result?: string | null };
    return Number(data.result ?? 0) || 0;
  } catch {
    return 0;
  }
}

/** Increment a bucket and return the new count (0 when unconfigured). */
export async function incrementDaily(userId: string, bucket: string): Promise<number> {
  if (!url || !token) return 0;
  const key = `ai:${bucket}:${userId}:${todayKey()}`;
  try {
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify([["INCR", key], ["EXPIRE", key, 172800]]),
      cache: "no-store",
    });
    if (!res.ok) return 0;
    const data = (await res.json()) as { result?: { result?: string }[] };
    return Number(data.result?.[0]?.result ?? 0) || 0;
  } catch {
    return 0;
  }
}

export interface GenerationQuota {
  /** Free-tier daily generation cap. */
  free: number;
  /** Prime daily generation cap. */
  prime: number;
}

export const GENERATION_QUOTA: GenerationQuota = { free: 5, prime: 30 };

/**
 * The daily cap for a user. Returns null when there is no cap information
 * (limiter unconfigured — fail open).
 */
export async function generationAllowance(premium: boolean): Promise<number | null> {
  if (!url || !token) return null;
  return premium ? GENERATION_QUOTA.prime : GENERATION_QUOTA.free;
}