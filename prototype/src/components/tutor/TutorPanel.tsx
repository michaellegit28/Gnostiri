import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, BookOpen, Check, Copy, Plus, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { announce } from "../../lib/a11y";
import { Link, useRoute } from "../../lib/router";
import { useMotionOK, useStore } from "../../lib/store";
import { cn } from "../../lib/utils";
import { USER } from "../../data/user";
import { Spark } from "../brand";
import { Segmented } from "../controls";
import { Sheet } from "../overlay";
import { Avatar, Button, IconButton, Kbd } from "../ui";
import { Options } from "../QuestionCard";
import { Inline, Rich } from "../Rich";
import { getThread, onTutorAsk, setThread, subscribeThread, tutorAsk } from "./bus";
import { tutorContextFor, type TutorMode } from "./context";
import { tutorReply, type TutorMessage } from "./engine";
import { streamReply } from "./stream";

/* ─────────────────────────────────────────────────────────────────────────────
   TUTOR
   One panel, three modes (Explain, Quiz, Socratic), and one context decided by
   the route. Replies stream in the way a model's would, unless motion is
   reduced, in which case they appear whole. Every answer carries its sources.
   ──────────────────────────────────────────────────────────────────────────── */

const MODE_HINT: Record<TutorMode, string> = {
  explain: "Direct answers, with sources.",
  quiz: "I ask, you answer, I explain.",
  socratic: "I question, you work it out.",
};

const TEXTAREA_ID = "tutor-input";

export function TutorPanel({ onClose, className }: { onClose: () => void; className?: string }) {
  const route = useRoute();
  const ctx = useMemo(() => tutorContextFor(route.path), [route.path]);
  const [mode, setMode] = useState<TutorMode>("explain");
  const [draft, setDraft] = useState("");
  const motionOK = useMotionOK();
  const logRef = useRef<HTMLDivElement>(null);

  // One conversation per context, held outside the component so that closing
  // the Tutor, or moving it between the dock and the sheet, keeps the thread.
  const thread = useSyncExternalStore(subscribeThread, () => getThread(ctx.id));
  const busy = thread.some((m) => m.streaming);

  // Keep the newest message in view.
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [thread]);

  const patch = (id: string, change: Partial<TutorMessage>) =>
    setThread(
      ctx.id,
      getThread(ctx.id).map((m) => (m.id === id ? { ...m, ...change } : m)),
    );

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    const history = getThread(ctx.id);
    const reply = tutorReply({ text, ctx, mode, history });
    const uid = `u-${Date.now()}`;
    const tid = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setThread(ctx.id, [
      ...history,
      { id: uid, role: "user", text },
      { id: tid, role: "tutor", text: "", streaming: true, quiz: reply.quiz, socratic: reply.socratic },
    ]);
    setDraft("");
    // The reply streams in from outside React (see stream.ts), so it survives
    // the panel closing or being remounted while it arrives.
    streamReply({ ctxId: ctx.id, id: tid, reply, instant: !motionOK });
  };

  // A page can open the Tutor and ask something in one action.
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => onTutorAsk((text) => sendRef.current(text)), []);

  const answerQuiz = (messageId: string, chosen: number) => {
    const history = getThread(ctx.id).map((m) => (m.id === messageId ? { ...m, chosen } : m));
    setThread(ctx.id, history);
    const q = history.find((m) => m.id === messageId)?.quiz;
    if (q) announce(chosen === q.answer ? `Correct. ${q.explanation}` : `Not quite. ${q.explanation}`);
  };

  return (
    <aside
      aria-label="Tutor"
      className={cn("flex h-full w-[var(--tutor-w)] shrink-0 flex-col border-l border-line bg-surface", className)}
    >
      <TutorHeader ctxLabel={ctx.label} mode={mode} onMode={setMode} onClose={onClose} />

      <div ref={logRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4" aria-busy={busy || undefined}>
        {thread.length === 0 ? (
          <div className="animate-fade-up">
            <div className="mb-4 flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold/15 text-gold-text">
                <Spark size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-body font-medium text-ink">Ask about this page</p>
                <p className="text-body-sm text-muted">
                  I am following <span className="text-ink">{ctx.label}</span>. {MODE_HINT[mode]}
                </p>
              </div>
            </div>
            <ul className="space-y-2" aria-label="Suggested questions">
              {ctx.prompts.map((p) => (
                <li key={p}>
                  <button
                    type="button"
                    onClick={() => send(p)}
                    className="w-full rounded-sm border border-line bg-surface-2 px-3 py-2.5 text-left text-body-sm text-ink transition-colors duration-fast hover:border-gold/50 hover:bg-wash-hover"
                  >
                    {p}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ol className="space-y-4">
            {thread.map((m) => (
              <li key={m.id}>
                {m.role === "user" ? (
                  <UserBubble text={m.text} />
                ) : (
                  <TutorBubble
                    message={m}
                    onAnswer={(chosen) => answerQuiz(m.id, chosen)}
                    onAsk={send}
                    onFeedback={(v) => patch(m.id, { feedback: m.feedback === v ? null : v })}
                    onCopy={() => {
                      void navigator.clipboard?.writeText(m.text.replace(/[*`]/g, ""));
                      patch(m.id, { saved: true });
                      announce("Answer copied");
                    }}
                  />
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      <form
        className="shrink-0 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <label htmlFor={TEXTAREA_ID} className="sr-only">
          Message the Tutor
        </label>
        <div className="rounded-sm border border-line-input bg-surface-2 focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/30">
          <textarea
            id={TEXTAREA_ID}
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(draft);
              }
            }}
            placeholder={mode === "quiz" ? "Ask for a question on this page…" : "Ask about this page…"}
            className="block w-full resize-none bg-transparent px-3 py-2 text-body text-ink placeholder:text-placeholder focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2 px-2 pb-2">
            <span className="hidden text-caption text-subtle @laptop:inline">
              <Kbd>Enter</Kbd> to send
            </span>
            <Button type="submit" size="sm" className="ml-auto" disabled={!draft.trim() || busy}>
              Send
            </Button>
          </div>
        </div>
      </form>
    </aside>
  );
}

function TutorHeader({
  ctxLabel,
  mode,
  onMode,
  onClose,
}: {
  ctxLabel: string;
  mode: TutorMode;
  onMode: (m: TutorMode) => void;
  onClose: () => void;
}) {
  return (
    <div className="shrink-0 border-b border-line px-4 py-3">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold/15 text-gold-text">
          <Spark size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-body font-semibold text-ink">Tutor</h2>
          <p className="truncate text-caption text-subtle" title={ctxLabel}>
            {ctxLabel}
          </p>
        </div>
        <IconButton label="Close Tutor" onClick={onClose}>
          <X className="h-5 w-5" aria-hidden />
        </IconButton>
      </div>
      <Segmented
        className="mt-3 flex w-full [&>button]:flex-1"
        label="Tutor mode"
        value={mode}
        onChange={onMode}
        items={[
          { value: "explain", label: "Explain" },
          { value: "quiz", label: "Quiz" },
          { value: "socratic", label: "Socratic" },
        ]}
      />
    </div>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end gap-2">
      <p className="max-w-[85%] rounded-md rounded-br-xs bg-accent px-3 py-2 text-body-sm text-accent-on">{text}</p>
      <Avatar name={USER.name} size="sm" className="mt-0.5" />
    </div>
  );
}

function TutorBubble({
  message,
  onAnswer,
  onAsk,
  onFeedback,
  onCopy,
}: {
  message: TutorMessage;
  onAnswer: (chosen: number) => void;
  onAsk: (text: string) => void;
  onFeedback: (v: "up" | "down") => void;
  onCopy: () => void;
}) {
  const { quiz } = message;
  return (
    <div className="flex gap-2.5">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gold/15 text-gold-text">
        <Spark size={14} />
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        {message.text ? (
          <div className="prose-meridian text-body-sm text-ink">
            <Rich text={message.text} />
            {message.streaming && (
              <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse bg-gold" aria-hidden />
            )}
          </div>
        ) : (
          message.streaming && <p className="text-caption text-subtle">Thinking…</p>
        )}

        {quiz && <QuizCard quiz={quiz} chosen={message.chosen} onAnswer={onAnswer} onNext={() => onAsk("Another question")} />}

        {!message.streaming && message.citations && message.citations.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.citations.map((c) => (
              <Link
                key={c.to + c.label}
                to={c.to}
                className="inline-flex items-center gap-1.5 rounded-xs border border-line bg-surface-2 px-2 py-1 text-caption text-muted transition-colors hover:border-line-strong hover:text-ink"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-gold-text" aria-hidden />
                {c.label}
              </Link>
            ))}
          </div>
        )}

        {!message.streaming && !quiz && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onFeedback("up")}
              aria-pressed={message.feedback === "up"}
              aria-label="Helpful"
              className={cn(
                "grid h-8 w-8 place-items-center rounded-xs text-subtle transition-colors hover:bg-wash-hover hover:text-ink",
                message.feedback === "up" && "text-gold-text",
              )}
            >
              <ThumbsUp className="h-3.5 w-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onFeedback("down")}
              aria-pressed={message.feedback === "down"}
              aria-label="Not helpful"
              className={cn(
                "grid h-8 w-8 place-items-center rounded-xs text-subtle transition-colors hover:bg-wash-hover hover:text-ink",
                message.feedback === "down" && "text-ink",
              )}
            >
              <ThumbsDown className="h-3.5 w-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={onCopy}
              aria-label="Copy answer"
              className="grid h-8 w-8 place-items-center rounded-xs text-subtle transition-colors hover:bg-wash-hover hover:text-ink"
            >
              {message.saved ? (
                <Check className="h-3.5 w-3.5 text-success-text" aria-hidden />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden />
              )}
            </button>
          </div>
        )}

        {!message.streaming && message.followUps && message.followUps.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 pt-0.5" aria-label="Follow-up questions">
            {message.followUps.map((f) => (
              <li key={f}>
                <button
                  type="button"
                  onClick={() => onAsk(f)}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-line px-2.5 py-1 text-caption text-muted transition-colors duration-fast hover:border-gold/50 hover:text-ink"
                >
                  {f}
                  <ArrowRight className="h-3 w-3" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function QuizCard({
  quiz,
  chosen,
  onAnswer,
  onNext,
}: {
  quiz: NonNullable<TutorMessage["quiz"]>;
  chosen: number | undefined;
  onAnswer: (n: number) => void;
  onNext: () => void;
}) {
  const answered = chosen !== undefined;
  const correct = chosen === quiz.answer;
  return (
    <div className="rounded-sm border border-line bg-surface-2 p-3">
      <p className="eyebrow mb-1.5">
        {quiz.subject} · {quiz.topic}
      </p>
      <p className="text-body-sm text-ink">
        <Inline text={quiz.stem} />
      </p>
      <Options question={quiz} chosen={chosen} onChoose={onAnswer} reveal={answered} />
      {answered && (
        <>
          <p className={cn("mt-3 text-caption", correct ? "text-success-text" : "text-danger-text")}>
            {correct ? "Correct." : "Not quite."} <Inline text={quiz.explanation} />
          </p>
          <Button variant="ghost" size="sm" className="mt-2" onClick={onNext}>
            Next question
          </Button>
        </>
      )}
    </div>
  );
}

/* ── Phone and tablet: the same panel in a sheet ─────────────────────────── */

export function TutorSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet label="Tutor" onClose={onClose} bodyClassName="overflow-hidden">
      <TutorPanel onClose={onClose} className="w-full border-l-0" />
    </Sheet>
  );
}

/* ── A card for the dashboards: the Tutor's opening line ─────────────────── */

export function TutorPromptCard({
  title,
  detail,
  prompts,
  className,
}: {
  title: string;
  detail: string;
  prompts: string[];
  className?: string;
}) {
  const { setTutor } = useStore();
  return (
    <section className={cn("plate p-4 @tablet:p-5", className)} aria-labelledby="tutor-card-title">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold/15 text-gold-text">
          <Spark size={18} />
        </span>
        <div className="min-w-0">
          <h2 id="tutor-card-title" className="text-body font-semibold text-ink">
            {title}
          </h2>
          <p className="text-body-sm text-muted">{detail}</p>
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {prompts.map((p) => (
          <li key={p}>
            <button
              type="button"
              onClick={() => {
                setTutor(true);
                tutorAsk(p);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-gold/30 bg-gold/10 px-3 py-1.5 text-left text-body-sm text-gold-text transition-colors duration-fast hover:bg-gold/20"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              {p}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
