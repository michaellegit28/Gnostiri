"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Sparkles } from "lucide-react";
import { useQueryParam } from "@/lib/query-param";
import { useDomain, DomainType } from "@/context/DomainContext";
import { useAuth } from "@/context/AuthContext";

type Message = { role: "user" | "assistant"; content: string };

type TutorQuestion = {
  id: string;
  type: string;
  questionText: string;
  options: string[];
  correctAnswer: string;
  explanation: string | null;
  markingGuide: string | null;
  subject: string;
  topic: string;
};

export default function TutorPage() {
  const { currentDomain, learningDomain, setCurrentDomain } = useDomain();
  // Read after mount: in a prerendered client component the search hook
  // collapses the whole server HTML to the Suspense fallback, which left the
  // tutor a blank "Loading Tutor..." shell.
  const domainParam = useQueryParam("domain");
  const topicIdParam = useQueryParam("topicId");
  // CBT review deep-link: /tutor?question=<id> carries the question under review.
  const questionId = useQueryParam("question");
  const domain = (domainParam as DomainType | null) || currentDomain || learningDomain;
  const topicId = topicIdParam;
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [remaining, setRemaining] = useState<number | "unlimited">(5);
  const [busy, setBusy] = useState(false);
  const [upgrade, setUpgrade] = useState(false);
  const [error, setError] = useState("");
  const [notConfigured, setNotConfigured] = useState(false);
  const [providerUnavailable, setProviderUnavailable] = useState(false);
  const [question, setQuestion] = useState<TutorQuestion | null>(null);

  useEffect(() => {
    if (!user || !domain) return;
    const params = new URLSearchParams({ domain });
    if (topicId) params.set("topicId", topicId);
    if (questionId) params.set("questionId", questionId);
    fetch(`/api/tutor?${params.toString()}`)
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data.messages)) setMessages(data.messages);
        if (typeof data.remaining === "number" || data.remaining === "unlimited") setRemaining(data.remaining);
        if (data.question) setQuestion(data.question);
      })
      .catch(() => undefined);
  }, [user, domain, topicIdParam, questionId]);

  async function send(event: FormEvent, action = "ask", promptOverride?: string) {
    event.preventDefault();
    const prompt = promptOverride ?? input.trim();
    if (!domain) { setError("Choose a learning domain to start the Tutor session."); return; }
    if ((!prompt && action !== "study_plan") || busy) return;
    const nextMessages: Message[] = [...messages, ...(prompt ? [{ role: "user" as const, content: prompt }] : [])];
    setMessages([...nextMessages, { role: "assistant", content: "" }]);
    setInput(""); setBusy(true); setError(""); setNotConfigured(false); setProviderUnavailable(false);
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain, topicId, questionId: questionId ?? undefined, action, message: prompt, messages }),
      });
      if (!response.ok) {
        const data = await response.json();
        setUpgrade(Boolean(data.upgrade));
        // A provider failure is the honest "not connected / not answering"
        // state, never a bare red error — the authored explanation and marking
        // guide stay on screen.
        if (data.notConfigured) setNotConfigured(true);
        if (data.providerUnavailable) setProviderUnavailable(true);
        throw new Error(data.error || "Tutor request failed");
      }
      const remainingHeader = response.headers.get("X-Tutor-Remaining");
      if (remainingHeader === "unlimited") setRemaining("unlimited"); else if (remainingHeader) setRemaining(Number(remainingHeader));
      const reader = response.body?.getReader(); if (!reader) throw new Error("Tutor stream unavailable");
      const decoder = new TextDecoder(); let buffer = ""; let answer = "";
      while (true) {
        const { value, done } = await reader.read(); if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n"); buffer = events.pop() || "";
        for (const eventText of events) {
          const line = eventText.split("\n").find((item) => item.startsWith("data: "));
          if (!line || line === "data: [DONE]") continue;
          try {
            const frame = JSON.parse(line.slice(6));
            // A stream that dies mid-answer reports the same honest state
            // instead of silently truncating.
            if (frame?.error) {
              if (frame.notConfigured) setNotConfigured(true);
              if (frame.providerUnavailable) setProviderUnavailable(true);
              setError(String(frame.error));
              continue;
            }
            answer += frame.token || "";
            setMessages([...nextMessages, { role: "assistant", content: answer }]);
          } catch { /* ignore malformed event frame */ }
        }
      }
      setMessages([...nextMessages, { role: "assistant", content: answer }]);
    } catch (err) { setError(err instanceof Error ? err.message : "Tutor request failed"); setMessages(nextMessages); }
    finally { setBusy(false); }
  }

  const quickActions: [string, string, string?][] = question
    ? [
        ["Explain this question", "ask", "Explain this question step by step. If it is a theory or practical item, assess against the examiner's marking guide point by point."],
        ["Why was I wrong?", "why_wrong", "Explain why my answer was wrong for this question."],
        ["Give a worked example", "ask", "Give me a worked example for this topic."],
        ["Similar question", "similar_question", "Generate a similar practice question."],
      ]
    : [
        ["Explain this", "ask", "Explain this topic clearly."],
        ["Why was I wrong?", "why_wrong", "Explain why my answer was wrong."],
        ["Give an example", "ask", "Give me a worked example."],
        ["Similar question", "similar_question", "Generate a similar practice question."],
        ["Create a study plan", "study_plan"],
      ];

  return (
    <main className="gn-aurora min-h-screen p-4 text-slate-100 md:p-10">
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        <div className="gn-aurora-bar h-1.5 w-full rounded-full" aria-hidden />
        <header className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <p className="text-sm capitalize text-violet-300">{domain || "Choose domain"} tutor</p>
            <h1 className="gn-aurora-text font-serif text-3xl font-bold">Ask Gnostiri Tutor</h1>
          </div>
          <Link href="/" className="inline-flex min-h-[44px] items-center rounded text-sm text-slate-400 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Close</Link>
        </header>

        {!domain && (
          <label className="text-sm">Select a domain
            <select value="" onChange={(event) => setCurrentDomain(event.target.value as DomainType)} className="ml-2 min-h-11 rounded-lg bg-slate-900 px-3">
              <option value="" disabled>Choose domain</option>
              <option value="highschool">High School</option>
              <option value="university">University</option>
              <option value="extras">Extras</option>
            </select>
          </label>
        )}

        {!user && <p className="rounded-lg border border-violet-500/30 bg-violet-500/10 p-4 text-slate-100">Sign in to use Tutor and save your learning history.</p>}

        {domain && <p className="text-sm text-slate-400">{remaining === "unlimited" ? "Unlimited Tutor interactions" : `${remaining}/5 interactions remaining today`}</p>}

        {question && (
          <section aria-labelledby="tutor-question" className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-4 md:p-5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-violet-300">
              <BookOpen className="h-4 w-4" aria-hidden /> Reviewing from your CBT
            </p>
            <h2 id="tutor-question" className="mt-1 text-sm font-semibold text-slate-100">
              {question.subject} · {question.topic}
              {question.type && question.type !== "mcq" ? ` · ${question.type} item` : ""}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{question.questionText}</p>
            {question.options.length > 0 && (
              <ul className="mt-2 space-y-1 text-sm text-slate-400">
                {question.options.map((opt, i) => <li key={i}>{String.fromCharCode(65 + i)}. {opt}</li>)}
              </ul>
            )}
            {question.explanation && (
              <p className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
                <span className="font-semibold">Authored worked explanation:</span> {question.explanation}
              </p>
            )}
            {question.type !== "mcq" && question.markingGuide && (
              <details className="mt-2 rounded-lg border border-line bg-surface-2/40 p-3">
                <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-slate-300">Examiner&apos;s marking guide</summary>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-300">{question.markingGuide}</p>
              </details>
            )}
          </section>
        )}

        {(notConfigured || providerUnavailable) && (
          <aside role="status" className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-slate-100">
            <p className="flex items-center gap-2 font-semibold text-gold-text">
              <Sparkles className="h-4 w-4" aria-hidden />
              {notConfigured ? "The AI tutor isn&apos;t connected yet" : "The AI tutor isn&apos;t answering right now"}
            </p>
            <p className="mt-1 text-slate-300">
              {notConfigured
                ? "No AI provider is connected, so no answer was generated. Any OpenAI-compatible provider can be plugged in later (OPENAI_API_KEY, OPENAI_BASE_URL, OPENAI_TUTOR_MODEL) with no code change"
                : "The provider we have configured isn't responding, so no answer was generated. Any OpenAI-compatible provider can be plugged in later (OPENAI_API_KEY, OPENAI_BASE_URL, OPENAI_TUTOR_MODEL) with no code change"}
              {" "}— until then, the authored explanation and marking guide above (when present) are still right here.
            </p>
            {error && <p className="mt-2 text-slate-300">{error}</p>}
          </aside>
        )}

        <section aria-live="polite" className="min-h-[50vh] space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-4 md:p-6">
          {messages.map((message, i) => (
            <article key={i} className={`max-w-[90%] whitespace-pre-wrap rounded-xl p-4 gn-motion ${message.role === "user" ? "ml-auto bg-surface-2/50" : "border border-violet-500/20 bg-violet-500/10"}${message.role === "assistant" && busy && !message.content ? " gn-skel" : ""}`}>
              <p className="mb-1 text-xs font-semibold uppercase text-slate-400">{message.role === "user" ? "You" : "Tutor"}</p>
              {message.content || (busy ? "Thinking…" : "")}
            </article>
          ))}
          {!messages.length && <p className="text-slate-400">Ask for an explanation, an example, or help with a question.</p>}
        </section>

        {error && !(notConfigured || providerUnavailable) && <p role="alert" className="text-red-300">{error}</p>}
        {upgrade && <aside className="rounded-xl border border-gold/30 bg-gold/10 p-4">You have reached the free daily limit. <Link className="underline" href="/pricing">Explore Premium</Link></aside>}

        <div className="flex flex-wrap gap-2">
          {quickActions.map(([label, action, prompt]) => (
            <button key={label} disabled={!user || !domain || busy} onClick={(event) => void send(event as unknown as FormEvent, action, prompt)}
              className="gn-motion min-h-11 rounded-full border border-slate-700 px-4 text-sm hover:border-violet-400/50 disabled:opacity-50">
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={(event) => void send(event)} className="flex gap-2">
          <input value={input} onChange={(event) => setInput(event.target.value)} disabled={!user || !domain || busy} aria-label="Message Tutor" placeholder="Ask a curriculum question…" className="min-h-12 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-4" />
          <button disabled={!user || !domain || busy || !input.trim()} className="min-h-12 rounded-lg bg-primary px-5 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50">Send</button>
        </form>
        <p className="text-xs text-slate-400">{remaining === "unlimited" ? "Unlimited Tutor interactions" : `${remaining}/5 remaining today`} · Tutor answers curriculum questions only.</p>
      </div>
    </main>
  );
}
