"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type KindOption = [kind: string, label: string];

/**
 * The proposal form. It only POSTs to the student API — the server owns the
 * caller's identity, the workflow status and every decision. Nothing here
 * decides, publishes or writes to the database.
 */
export default function ContributionForm({ kinds }: { kinds: KindOption[] }) {
  const router = useRouter();
  const [kind, setKind] = useState(kinds[0]?.[0] ?? "correction");
  const [title, setTitle] = useState("");
  const [targetRef, setTargetRef] = useState("");
  const [currentExcerpt, setCurrentExcerpt] = useState("");
  const [proposedCorrection, setProposedCorrection] = useState("");
  const [body, setBody] = useState("");
  const [justification, setJustification] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/university/contributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          title: title.trim() || undefined,
          targetRef: targetRef.trim() || undefined,
          currentExcerpt: currentExcerpt.trim() || undefined,
          proposedCorrection: proposedCorrection.trim() || undefined,
          body: body.trim() || undefined,
          justification: justification.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Could not submit your proposal");
        setBusy(false);
        return;
      }
      setMessage("Proposal submitted. The administrators will review it and you will be notified.");
      setTitle("");
      setTargetRef("");
      setCurrentExcerpt("");
      setProposedCorrection("");
      setBody("");
      setJustification("");
      setBusy(false);
      router.refresh();
    } catch {
      setError("Could not submit your proposal — check your connection");
      setBusy(false);
    }
  }

  const isCorrection = kind === "correction";
  const isMaterial = kind === "study-material";
  const inputClass =
    "min-h-[44px] w-full rounded-xl border border-white/15 bg-bg px-3 text-sm text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";
  const areaClass =
    "w-full rounded-xl border border-white/15 bg-bg px-3 py-2 text-sm text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="contribution-kind" className="block text-sm font-semibold text-slate-200">
          What are you proposing?
        </label>
        <select
          id="contribution-kind"
          name="kind"
          value={kind}
          onChange={(event) => setKind(event.target.value)}
          className={inputClass}
        >
          {kinds.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {isCorrection ? (
        <>
          <div className="space-y-2">
            <label htmlFor="contribution-target" className="block text-sm font-semibold text-slate-200">
              What is it about?
            </label>
            <input
              id="contribution-target"
              name="targetRef"
              value={targetRef}
              onChange={(event) => setTargetRef(event.target.value)}
              required
              placeholder="e.g. lesson:photosynthesis-light-reactions or the page you were reading"
              className={inputClass}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="contribution-current" className="block text-sm font-semibold text-slate-200">
              What does it currently say? <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="contribution-current"
              name="currentExcerpt"
              rows={2}
              value={currentExcerpt}
              onChange={(event) => setCurrentExcerpt(event.target.value)}
              className={areaClass}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="contribution-correction" className="block text-sm font-semibold text-slate-200">
              What should it say instead?
            </label>
            <textarea
              id="contribution-correction"
              name="proposedCorrection"
              rows={3}
              required
              value={proposedCorrection}
              onChange={(event) => setProposedCorrection(event.target.value)}
              className={areaClass}
            />
          </div>
        </>
      ) : (
        <>
          <div className="space-y-2">
            <label htmlFor="contribution-title" className="block text-sm font-semibold text-slate-200">
              {isMaterial ? "Title of the material" : "Proposed title"}
            </label>
            <input
              id="contribution-title"
              name="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              maxLength={200}
              className={inputClass}
            />
          </div>
          {isMaterial && (
            <div className="space-y-2">
              <label htmlFor="contribution-body" className="block text-sm font-semibold text-slate-200">
                The material <span className="font-normal text-slate-400">(or leave empty and link it below)</span>
              </label>
              <textarea
                id="contribution-body"
                name="body"
                rows={6}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                className={areaClass}
              />
            </div>
          )}
          {!isMaterial && (
            <div className="space-y-2">
              <label htmlFor="contribution-ref" className="block text-sm font-semibold text-slate-200">
                Where does it fit? <span className="font-normal text-slate-400">(course, level, department — optional)</span>
              </label>
              <input
                id="contribution-ref"
                name="targetRef"
                value={targetRef}
                onChange={(event) => setTargetRef(event.target.value)}
                className={inputClass}
              />
            </div>
          )}
        </>
      )}

      <div className="space-y-2">
        <label htmlFor="contribution-justification" className="block text-sm font-semibold text-slate-200">
          Why should the administrators take it forward?
        </label>
        <textarea
          id="contribution-justification"
          name="justification"
          rows={3}
          maxLength={2000}
          value={justification}
          onChange={(event) => setJustification(event.target.value)}
          className={areaClass}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-emerald-300">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Submitting…" : "Submit proposal"}
      </button>
    </form>
  );
}
