import type { TutorMessage } from "./engine";

/* ─────────────────────────────────────────────────────────────────────────────
   TUTOR MAILBOX AND THREADS
   Two pieces of module state, so the Tutor can be unmounted and remounted
   (closed, reopened, docked, or turned into a sheet) without losing anything:

   · The mailbox holds one question handed over by a page ("Explain this in
     plain words") until the panel mounts, so a card can open the Tutor and ask
     in the same click.
   · The threads hold one conversation per context. The panel reads and writes
     them through useSyncExternalStore.
   ──────────────────────────────────────────────────────────────────────────── */

type Listener = (text: string) => void;

const listeners = new Set<Listener>();
let waiting: { text: string; at: number } | null = null;

export function tutorAsk(text: string) {
  if (listeners.size > 0) listeners.forEach((fn) => fn(text));
  else waiting = { text, at: Date.now() };
}

export function onTutorAsk(fn: Listener) {
  listeners.add(fn);
  if (waiting) {
    const { text, at } = waiting;
    waiting = null;
    // A question left in the mailbox for more than a moment is stale.
    if (Date.now() - at < 3_000) fn(text);
  }
  return () => {
    listeners.delete(fn);
  };
}

const EMPTY: TutorMessage[] = [];
const threads = new Map<string, TutorMessage[]>();
const subscribers = new Set<() => void>();

export function getThread(id: string): TutorMessage[] {
  return threads.get(id) ?? EMPTY;
}

export function setThread(id: string, next: TutorMessage[]) {
  threads.set(id, next);
  subscribers.forEach((fn) => fn());
}

export function subscribeThread(fn: () => void) {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}
