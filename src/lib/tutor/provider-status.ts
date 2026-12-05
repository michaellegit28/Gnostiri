// Tutor provider failure classification.
//
// Live production finding (2026-12-05): the configured provider answered
// 410 Gone (`nvcf-error-source: gateway_rejected`) for every tutor request.
// The route turned that into a bare {"error":"Tutor unavailable"} 503 — the
// learner saw a red error and nothing else, even though the authored
// explanation and examiner's marking guide were right there.
//
// A provider failure is never our bug and never a 500. It is always the honest
// "the AI tutor isn't connected / isn't answering" state, with the env knobs
// named so any OpenAI-compatible provider can be plugged in later with no code
// change (owner directive: Atria-Dawn may be reconfigured at any time).

export interface TutorProviderFailure {
  /** Always 503 — a provider failure is upstream, not a server fault. */
  status: 503;
  /** Plain-language, learner-safe message. Never carries provider internals. */
  error: string;
  /** No working provider: the learner is told the tutor isn't connected yet. */
  notConfigured: boolean;
  /** A provider is set but is not answering (rejected, retired, busy, sick). */
  providerUnavailable: boolean;
}

const ENV_KNOBS = "OPENAI_API_KEY, OPENAI_BASE_URL, OPENAI_TUTOR_MODEL";

/** Pull an HTTP-ish status out of whatever the provider SDK threw. */
function statusOf(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const candidate = error as {
    status?: unknown;
    statusCode?: unknown;
    response?: { status?: unknown };
    error?: { status?: unknown };
  };
  for (const value of [candidate.status, candidate.statusCode, candidate.response?.status, candidate.error?.status]) {
    const parsed = typeof value === "number" ? value : Number(value);
    if (Number.isFinite(parsed) && parsed >= 100 && parsed < 600) return parsed;
  }
  return null;
}

/**
 * Map a provider failure onto the honest response body.
 *
 * - 401/403 (credentials rejected), 404 (model/endpoint gone) and 410
 *   (endpoint retired — the live production case) mean there is no working
 *   connection: `notConfigured` is true so the learner gets the honest panel.
 * - 429 (busy) and 5xx/unreachable are transient: the provider IS configured,
 *   so `notConfigured` stays false and the learner is told to retry.
 */
export function classifyProviderFailure(error: unknown): TutorProviderFailure {
  const status = statusOf(error);

  if (status === 401 || status === 403) {
    return {
      status: 503,
      error: `The configured AI provider rejected our credentials. Any OpenAI-compatible provider can be plugged in later (${ENV_KNOBS}) with no code change.`,
      notConfigured: true,
      providerUnavailable: true,
    };
  }
  if (status === 404) {
    return {
      status: 503,
      error: `The configured AI provider no longer serves that model. Any OpenAI-compatible provider can be plugged in later (${ENV_KNOBS}) with no code change.`,
      notConfigured: true,
      providerUnavailable: true,
    };
  }
  if (status === 410) {
    return {
      status: 503,
      error: `The configured AI provider retired that model endpoint. Any OpenAI-compatible provider can be plugged in later (${ENV_KNOBS}) with no code change.`,
      notConfigured: true,
      providerUnavailable: true,
    };
  }
  if (status === 429) {
    return {
      status: 503,
      error: "The AI provider is busy right now — try again in a moment.",
      notConfigured: false,
      providerUnavailable: true,
    };
  }
  if (status !== null && status >= 500) {
    return {
      status: 503,
      error: "The AI provider didn't answer. Try again in a moment.",
      notConfigured: false,
      providerUnavailable: true,
    };
  }
  return {
    status: 503,
    error: "The AI provider couldn't be reached. Try again in a moment.",
    notConfigured: false,
    providerUnavailable: true,
  };
}
