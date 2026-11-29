"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, ClipboardList, Plus, Sparkles, X } from "lucide-react";

/**
 * One assessment: author its items, take it, and read the graded result.
 *
 * Scoring is server-side and deterministic — this UI only ever sends option
 * picks and displays the score the server returns. The author view is the
 * only place the key is visible (it is the learner's own authoring view);
 * the take view never marks the correct option.
 */

interface Option {
  id: string;
  text: string;
}

interface Item {
  id: string;
  type: "mcq";
  prompt: string;
  options: Option[];
  correctOptionId: string;
  explanation?: string;
}

interface ItemFeedback {
  itemId: string;
  prompt: string;
  chosenOptionId: string | null;
  correctOptionId: string;
  correct: boolean;
  explanation?: string;
}

interface AttemptResult {
  score: number;
  correctCount: number;
  total: number;
  feedback: ItemFeedback[];
}

interface AttemptRow {
  id: string;
  score: number | null;
  createdAt: string;
}

export default function AssessmentDetail({ assessmentId }: { assessmentId: string; title: string }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Take state
  const [taking, setTaking] = useState(false);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [result, setResult] = useState<AttemptResult | null>(null);

  // Authoring state
  const [prompt, setPrompt] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState("");

  // Generation state (the model authors; the key is still stored server-side)
  const [notes, setNotes] = useState<{ id: string; title: string }[]>([]);
  const [noteId, setNoteId] = useState("");
  const [pasted, setPasted] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generateNote, setGenerateNote] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [itemsRes, attemptsRes] = await Promise.all([
        fetch(`/api/ai/assessments/${assessmentId}/items`, { cache: "no-store" }),
        fetch(`/api/ai/assessments/${assessmentId}/attempt`, { cache: "no-store" }),
      ]);
      if (itemsRes.status === 401) return;
      const itemsData = await itemsRes.json();
      if (!itemsRes.ok) {
        setItems([]);
        setError(typeof itemsData.error === "string" ? itemsData.error : "This assessment is unavailable right now.");
        return;
      }
      setItems(Array.isArray(itemsData.items) ? itemsData.items : []);
      if (attemptsRes.ok) {
        const attemptsData = await attemptsRes.json();
        setAttempts(Array.isArray(attemptsData.attempts) ? attemptsData.attempts : []);
      }
    } catch {
      setError("Could not load this assessment. Check your connection.");
    }
  }, [assessmentId]);

  useEffect(() => {
    void load();
  }, [load]);

  // The learner's own notes are the honest generation source.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/notes", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { notes: [] }))
      .then((data: { notes?: { id: string; title: string }[] }) => {
        if (!cancelled) setNotes(Array.isArray(data.notes) ? data.notes.map((n) => ({ id: n.id, title: n.title })) : []);
      })
      .catch(() => {
        if (!cancelled) setNotes([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function addItem() {
    if (!prompt.trim()) {
      setError("A question is required.");
      return;
    }
    // Keep each option's original index so the "correct" radio still maps to
    // the same option after blank inputs are dropped.
    const filled = options
      .map((text, index) => ({ text: text.trim(), index }))
      .filter((entry) => entry.text);
    if (filled.length < 2) {
      setError("Add at least two options.");
      return;
    }
    const correctFilledIndex = filled.findIndex((entry) => entry.index === correctIndex);
    if (correctFilledIndex < 0) {
      setError("Mark a filled option as correct.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/ai/assessments/${assessmentId}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          options: filled.map((entry) => entry.text),
          correctIndex: correctFilledIndex,
          explanation: explanation.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save the item");
      setPrompt("");
      setOptions(["", ""]);
      setCorrectIndex(0);
      setExplanation("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the item");
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    const responses = (items ?? [])
      .filter((item) => picks[item.id])
      .map((item) => ({ itemId: item.id, optionId: picks[item.id] }));
    if (responses.length === 0) {
      setError("Answer at least one item before submitting.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/ai/assessments/${assessmentId}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ responses }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not grade this attempt");
      // The score is the server's — this UI never computes one.
      setResult({
        score: data.score,
        correctCount: data.correctCount,
        total: data.total,
        feedback: Array.isArray(data.feedback) ? data.feedback : [],
      });
      setTaking(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not grade this attempt");
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    const body = noteId ? { noteId } : pasted.trim() ? { text: pasted } : null;
    if (!body) {
      setError("Pick one of your notes, or paste source text.");
      return;
    }
    setGenerating(true);
    setError("");
    setGenerateNote("");
    try {
      const res = await fetch(`/api/ai/assessments/${assessmentId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not generate items");
      const added = typeof data.added === "number" ? data.added : 0;
      const skipped = typeof data.skipped === "number" ? data.skipped : 0;
      setGenerateNote(
        skipped > 0 ? `${added} item${added === 1 ? "" : "s"} added · ${skipped} dropped for failing the invariants` : `${added} item${added === 1 ? "" : "s"} added`
      );
      setPasted("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate items");
    } finally {
      setGenerating(false);
    }
  }

  const total = items?.length ?? 0;

  if (result) {
    return (
      <div className="mt-4 space-y-4 rounded-xl border border-line bg-bg p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="font-serif text-lg font-bold text-ink">
            {result.correctCount} of {result.total} correct · {Math.round(result.score * 100)}%
          </p>
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setPicks({});
            }}
            className="gn-motion inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line px-4 text-sm font-semibold text-muted transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to items
          </button>
        </div>
        <ol className="space-y-3">
          {result.feedback.map((entry) => (
            <li
              key={entry.itemId}
              className={`rounded-xl border p-4 ${
                entry.correct ? "border-success/40 bg-success/10" : "border-warning/40 bg-warning/10"
              }`}
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                {entry.correct ? (
                  <Check className="h-4 w-4 text-success" aria-hidden />
                ) : (
                  <X className="h-4 w-4 text-warning" aria-hidden />
                )}
                {entry.prompt}
              </p>
              {entry.explanation ? <p className="mt-2 text-sm text-muted">{entry.explanation}</p> : null}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (taking && items) {
    return (
      <div className="mt-4 space-y-4 rounded-xl border border-line bg-bg p-4">
        <p className="text-sm text-muted">Answer every item — the score is computed server-side when you submit.</p>
        <ol className="space-y-4">
          {items.map((item, index) => (
            <li key={item.id}>
              <fieldset className="rounded-xl border border-line bg-surface/40 p-4">
                <legend className="px-1 text-sm font-semibold text-ink">
                  {index + 1}. {item.prompt}
                </legend>
                <div className="mt-2 space-y-1">
                  {item.options.map((option) => (
                    <label
                      key={option.id}
                      className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-muted transition-colors hover:text-ink"
                    >
                      <input
                        type="radio"
                        name={item.id}
                        value={option.id}
                        checked={picks[item.id] === option.id}
                        onChange={() => setPicks((prev) => ({ ...prev, [item.id]: option.id }))}
                        className="h-4 w-4 accent-[rgb(var(--primary))]"
                      />
                      {option.text}
                    </label>
                  ))}
                </div>
              </fieldset>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void submit()}
            disabled={busy}
            className="gn-motion inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {busy ? "Grading…" : "Submit for grading"}
          </button>
          <button
            type="button"
            onClick={() => setTaking(false)}
            className="gn-motion inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line px-4 text-sm font-semibold text-muted transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-4 rounded-xl border border-line bg-bg p-4">
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{total} item{total === 1 ? "" : "s"}</p>
        <button
          type="button"
          onClick={() => {
            setTaking(true);
            setError("");
          }}
          disabled={total === 0}
          className="gn-motion inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/60 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ClipboardList className="h-4 w-4" aria-hidden />
          Take assessment
        </button>
      </div>

      {items && items.length > 0 ? (
        <ol className="space-y-2">
          {items.map((item, index) => (
            <li key={item.id} className="rounded-xl border border-line bg-surface/40 p-4">
              <p className="text-sm font-semibold text-ink">
                {index + 1}. {item.prompt}
              </p>
              <ul className="mt-2 space-y-1">
                {item.options.map((option) => (
                  <li
                    key={option.id}
                    className={`flex items-center gap-2 text-sm ${
                      option.id === item.correctOptionId ? "text-success" : "text-muted"
                    }`}
                  >
                    {option.id === item.correctOptionId ? <Check className="h-3.5 w-3.5" aria-hidden /> : null}
                    {option.text}
                    {option.id === item.correctOptionId ? <span className="text-xs">(correct)</span> : null}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted">No items yet — add your first question below.</p>
      )}

      <div className="space-y-3 border-t border-line pt-4">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <Sparkles className="h-4 w-4 text-electric-text" aria-hidden />
          Generate items with AI
        </p>
        {generateNote && (
          <p role="status" className="text-sm text-success">
            {generateNote}
          </p>
        )}
        <label className="block text-sm text-muted">
          From one of your notes
          <select
            value={noteId}
            onChange={(e) => setNoteId(e.target.value)}
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-line bg-bg px-3 text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option value="">Pick a note…</option>
            {notes.map((note) => (
              <option key={note.id} value={note.id}>
                {note.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-muted">
          …or paste source text
          <textarea
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={3}
            placeholder="Paste lecture notes or a summary to generate from"
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink placeholder:text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>
        <button
          type="button"
          onClick={() => void generate()}
          disabled={generating}
          className="gn-motion inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line-strong px-5 text-sm font-semibold text-ink transition-colors hover:border-primary/60 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          {generating ? "Generating…" : "Generate items"}
        </button>
        <p className="text-xs text-subtle">
          The model writes the questions; the answer key is stored server-side and every item still has to pass the
          invariants before it lands.
        </p>
      </div>

      <div className="space-y-3 border-t border-line pt-4">
        <label className="block text-sm text-muted">
          Question
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            placeholder="e.g. Which receptor does amiodarone primarily block?"
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink placeholder:text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm text-muted">Options — pick the correct one</legend>
          {options.map((text, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type="radio"
                name={`correct-${assessmentId}`}
                checked={correctIndex === index}
                onChange={() => setCorrectIndex(index)}
                aria-label={`Option ${index + 1} is correct`}
                className="h-4 w-4 accent-[rgb(var(--primary))]"
              />
              <input
                type="text"
                value={text}
                onChange={(e) =>
                  setOptions((prev) => prev.map((value, i) => (i === index ? e.target.value : value)))
                }
                placeholder={`Option ${index + 1}`}
                className="min-h-[44px] flex-1 rounded-lg border border-line bg-bg px-3 text-sm text-ink placeholder:text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              {options.length > 2 ? (
                <button
                  type="button"
                  onClick={() => {
                    setOptions((prev) => prev.filter((_value, i) => i !== index));
                    setCorrectIndex((prev) => (prev >= index && prev > 0 ? prev - 1 : prev));
                  }}
                  aria-label={`Remove option ${index + 1}`}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-subtle transition-colors hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              ) : null}
            </div>
          ))}
          {options.length < 5 ? (
            <button
              type="button"
              onClick={() => setOptions((prev) => [...prev, ""])}
              className="gn-motion inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-electric-text underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Add option
            </button>
          ) : null}
        </fieldset>
        <label className="block text-sm text-muted">
          Explanation (shown after the attempt)
          <input
            type="text"
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-line bg-bg px-3 text-ink placeholder:text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>
        <button
          type="button"
          onClick={() => void addItem()}
          disabled={busy}
          className="gn-motion inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Plus className="h-4 w-4" aria-hidden />
          {busy ? "Saving…" : "Add item"}
        </button>
      </div>

      {attempts.length > 0 ? (
        <div className="border-t border-line pt-4">
          <p className="text-sm font-semibold text-ink">Recent attempts</p>
          <ul className="mt-2 space-y-1">
            {attempts.map((attempt) => (
              <li key={attempt.id} className="flex items-center justify-between text-sm text-muted">
                <span>{Math.round((attempt.score ?? 0) * 100)}%</span>
                <span className="text-xs">
                  {new Date(attempt.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}