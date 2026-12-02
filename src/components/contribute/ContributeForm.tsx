"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";

/**
 * The upload form. JSON in, verdict out.
 *
 * The server is the gate (src/lib/question-set-validator.ts runs there), so
 * this component never decides anything itself — it reports what the server
 * said, including exactly which rows were rejected and why, so a contributor
 * can fix their set rather than guess.
 */
export default function ContributeForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [boardSlug, setBoardSlug] = useState("");
  const [boardName, setBoardName] = useState("");
  const [subjectSlug, setSubjectSlug] = useState("");
  const [questions, setQuestions] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ accepted: number; rejected: number; detail: { index: number; reason: string }[] } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    try {
      let parsed: unknown;
      try {
        parsed = JSON.parse(questions);
      } catch {
        throw new Error("That is not valid JSON — paste the array of questions.");
      }
      const res = await fetch("/api/question-sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          proposedBoardSlug: boardSlug,
          proposedBoardName: boardName,
          subjectSlug,
          questions: parsed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const detail = Array.isArray(data.rejected)
          ? ` — ${data.rejected.map((r: { index: number; reason: string }) => `#${r.index + 1}: ${r.reason}`).join("; ")}`
          : "";
        throw new Error((data.error || "The upload was not accepted") + detail);
      }
      setResult({ accepted: data.accepted, rejected: data.rejected, detail: data.rejectedDetail ?? [] });
      setQuestions("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="gn-card space-y-5 p-6 md:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm text-muted">
          Set title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={3}
            placeholder="Physics 2024 objective bank"
            className="mt-2 block min-h-[48px] w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-slate-100"
          />
        </label>
        <label className="block text-sm text-muted">
          Proposed board slug
          <input
            value={boardSlug}
            onChange={(e) => setBoardSlug(e.target.value.toLowerCase())}
            required
            pattern="[a-z0-9-]{2,60}"
            placeholder="waec"
            className="mt-2 block min-h-[48px] w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-slate-100"
          />
        </label>
        <label className="block text-sm text-muted">
          Board display name (optional)
          <input
            value={boardName}
            onChange={(e) => setBoardName(e.target.value)}
            placeholder="WAEC (WASSCE)"
            className="mt-2 block min-h-[48px] w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-slate-100"
          />
        </label>
        <label className="block text-sm text-muted">
          Subject slug
          <input
            value={subjectSlug}
            onChange={(e) => setSubjectSlug(e.target.value.toLowerCase())}
            required
            pattern="[a-z0-9-]{2,60}"
            placeholder="physics"
            className="mt-2 block min-h-[48px] w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-slate-100"
          />
        </label>
      </div>

      <label className="block text-sm text-muted">
        Questions (JSON array)
        <textarea
          value={questions}
          onChange={(e) => setQuestions(e.target.value)}
          required
          rows={10}
          placeholder={'[\n  {\n    "id": "waec-physics-q1",\n    "topicSlug": "mechanics",\n    "questionText": "…",\n    "options": ["…", "…", "…", "…"],\n    "correctAnswer": "…",\n    "explanation": "…",\n    "difficulty": "medium"\n  }\n]'}
          className="mt-2 block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100"
        />
      </label>

      <button
        type="submit"
        disabled={busy}
        className="gn-btn-gold inline-flex min-h-[48px] items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold disabled:opacity-50"
      >
        <Upload className="h-4 w-4" aria-hidden />
        {busy ? "Verifying…" : "Submit for review"}
      </button>

      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}

      {result && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          <p className="font-semibold">
            {result.accepted} question{result.accepted === 1 ? "" : "s"} held as a private draft.
          </p>
          {result.rejected > 0 && (
            <ul className="mt-2 space-y-1 text-xs">
              {result.detail.slice(0, 12).map((r) => (
                <li key={`${r.index}-${r.reason}`}>
                  Row {r.index + 1} rejected: {r.reason}
                </li>
              ))}
              {result.detail.length > 12 && <li>…and {result.detail.length - 12} more.</li>}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}