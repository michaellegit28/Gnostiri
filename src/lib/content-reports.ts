import { z } from "zod";

export const REPORT_TARGET_TYPES = ["lesson", "question", "topic", "assessmentItem"] as const;
export const REPORT_CATEGORIES = ["incorrect", "unclear", "typo", "missing", "inappropriate", "other"] as const;
export const REPORT_STATUSES = ["open", "suspected", "triaged", "fixed", "rejected"] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

// Where a finding came from. A learner report is human-origin; AI review and
// validators are machine-origin and must never be mistaken for verified.
export const REPORT_SOURCES = ["learner-report", "ai-review", "validator"] as const;
export type ReportSource = (typeof REPORT_SOURCES)[number];

// Severity is triage priority, not correctness. A "blocker" is not yet verified.
export const REPORT_SEVERITIES = ["blocker", "major", "minor", "info"] as const;
export type ReportSeverity = (typeof REPORT_SEVERITIES)[number];

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: "Open",
  suspected: "Suspected",
  triaged: "Triaged",
  fixed: "Fixed",
  rejected: "Not upheld",
};

export const REPORT_STATUS_TRANSITIONS: Record<ReportStatus, readonly ReportStatus[]> = {
  open: ["suspected", "triaged", "rejected"],
  suspected: ["triaged", "fixed", "rejected"],
  triaged: ["open", "fixed", "rejected"],
  fixed: ["triaged"],
  rejected: ["triaged"],
};

export function isReportStatus(value: string): value is ReportStatus {
  return (REPORT_STATUSES as readonly string[]).includes(value);
}

export function isReportSource(value: string): value is ReportSource {
  return (REPORT_SOURCES as readonly string[]).includes(value);
}

export function isReportSeverity(value: string): value is ReportSeverity {
  return (REPORT_SEVERITIES as readonly string[]).includes(value);
}

export const REPORT_SEVERITY_LABELS: Record<ReportSeverity, string> = {
  blocker: "Blocker",
  major: "Major",
  minor: "Minor",
  info: "Info",
};

export const REPORT_SOURCE_LABELS: Record<ReportSource, string> = {
  "learner-report": "Learner report",
  "ai-review": "AI review",
  validator: "Validator",
};

/**
 * A suspected finding is NOT verified. Only `fixed` is the verified outcome;
 * `suspected` means "a human or machine flagged this and no one has decided."
 */
export function isSuspectedReport(status: string): boolean {
  return status === "suspected";
}

export function isInternalTargetUrl(value: string): boolean {
  return (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !/[\u0000-\u0020]/.test(value)
  );
}

export const contentReportSchema = z.object({
  domain: z.enum(["highschool", "university", "extras"]),
  targetType: z.enum(REPORT_TARGET_TYPES),
  targetId: z.string().min(1).max(120),
  targetUrl: z.string().min(1).max(500).refine(isInternalTargetUrl, "Must be an internal Gnostiri path"),
  targetTitle: z.string().max(300).optional(),
  category: z.enum(REPORT_CATEGORIES),
  detail: z.string().min(1).max(2000),
});

export type ContentReportInput = z.infer<typeof contentReportSchema>;
