import { announce } from "../../lib/a11y";
import { getThread, setThread } from "./bus";
import type { Reply, TutorMessage } from "./engine";

/* ─────────────────────────────────────────────────────────────────────────────
   THE SIMULATED MODEL
   A reply arrives the way a model's would: a short pause, then the text in
   chunks of whole words. It runs outside React and writes straight to the
   thread store, so it makes no difference whether the panel is open, docked,
   in a sheet, or being remounted while the answer arrives. Reduced motion (or
   Lite Mode) gets the whole reply at once.
   ──────────────────────────────────────────────────────────────────────────── */

export function streamReply(job: { ctxId: string; id: string; reply: Reply; instant: boolean }) {
  const { ctxId, id, reply } = job;
  const full = reply.text;

  const patch = (change: Partial<TutorMessage>) =>
    setThread(
      ctxId,
      getThread(ctxId).map((m) => (m.id === id ? { ...m, ...change } : m)),
    );

  const finish = () => {
    patch({ text: full, streaming: false, citations: reply.citations, followUps: reply.followUps });
    announce(reply.quiz ? "The Tutor asked you a question." : full.replace(/[*`#]/g, "").slice(0, 220));
  };

  if (job.instant) {
    finish();
    return;
  }

  const words = full.split(/(\s+)/);
  const step = Math.max(1, Math.ceil(words.length / 46));
  let i = 0;
  const tick = () => {
    i = Math.min(words.length, i + step);
    patch({ text: words.slice(0, i).join("") });
    if (i < words.length) window.setTimeout(tick, 26);
    else window.setTimeout(finish, 90);
  };
  window.setTimeout(tick, 240);
}
