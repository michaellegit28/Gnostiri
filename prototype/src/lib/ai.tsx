import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { announce } from "./a11y";
import { useMotionOK, useStore } from "./store";

/* ─────────────────────────────────────────────────────────────────────────────
   AI RUNTIME
   In the product, every AI action is a request that takes time, can be
   cancelled, and can fail. The prototype keeps that shape with a scripted
   task: a label, a few steps, and a callback. Components show the steps as a
   trace next to the thing being worked on, and the shell shows the same
   activity as one quiet status line.

   Nothing here calls a model. The work is simulated; the states are real.
   ──────────────────────────────────────────────────────────────────────────── */

export type TaskStep = { label: string; detail?: string; ms?: number };
export type StepState = "pending" | "running" | "done";
export type TaskStatus = "idle" | "running" | "done" | "offline";

export type Task = {
  status: TaskStatus;
  label: string;
  steps: { label: string; detail?: string; state: StepState }[];
};

const IDLE: Task = { status: "idle", label: "", steps: [] };

/* ── One busy registry for the whole app ─────────────────────────────────── */

let busyLabel: string | null = null;
let busyCount = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const busy = {
  start(label: string) {
    busyCount += 1;
    busyLabel = label;
    emit();
  },
  stop() {
    busyCount = Math.max(0, busyCount - 1);
    if (busyCount === 0) busyLabel = null;
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  snapshot: () => busyLabel,
};

/** The label of whatever Gnostiri is doing right now, or null. */
export function useAiBusy(): string | null {
  return useSyncExternalStore(busy.subscribe, busy.snapshot, () => null);
}

/* ── A scripted task ─────────────────────────────────────────────────────── */

export function useTask() {
  const { state } = useStore();
  const motionOK = useMotionOK();
  const [task, setTask] = useState<Task>(IDLE);
  const timers = useRef<number[]>([]);
  const running = useRef(false);

  const clear = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  useEffect(() => clear, [clear]);

  const run = useCallback(
    (label: string, steps: TaskStep[], onDone: () => void) => {
      clear();
      if (state.aiState === "offline") {
        setTask({ status: "offline", label, steps: steps.map((s) => ({ label: s.label, detail: s.detail, state: "pending" as const })) });
        announce("Gnostiri is offline. Nothing was changed.");
        return;
      }
      running.current = true;
      busy.start(label);
      setTask({ status: "running", label, steps: steps.map((s, i) => ({ label: s.label, detail: s.detail, state: i === 0 ? ("running" as const) : ("pending" as const) })) });
      let at = 0;
      steps.forEach((step, i) => {
        // With motion reduced the steps still appear, so the trace stays
        // readable; they simply do not linger.
        at += motionOK ? (step.ms ?? 520) : 140;
        const id = window.setTimeout(() => {
          setTask((prev) => ({
            ...prev,
            status: i === steps.length - 1 ? "done" : prev.status,
            steps: prev.steps.map((s, j) => ({ ...s, state: j <= i ? ("done" as const) : j === i + 1 ? ("running" as const) : ("pending" as const) })),
          }));
          if (i === steps.length - 1) {
            running.current = false;
            busy.stop();
            onDone();
          }
        }, at);
        timers.current.push(id);
      });
    },
    [clear, motionOK, state.aiState],
  );

  const cancel = useCallback(() => {
    clear();
    if (running.current) {
      running.current = false;
      busy.stop();
      announce("Stopped. Nothing was changed.");
    }
    setTask(IDLE);
  }, [clear]);

  const reset = useCallback(() => {
    clear();
    if (running.current) {
      running.current = false;
      busy.stop();
    }
    setTask(IDLE);
  }, [clear]);

  return { task, run, cancel, reset };
}

/* ── Streaming text ──────────────────────────────────────────────────────── */

/**
 * Reveals `text` a piece at a time while `active` is true. With motion
 * reduced, the whole text arrives at once: streaming is decoration, and the
 * words must never wait for it.
 */
export function useStream(text: string, active: boolean): { shown: string; done: boolean } {
  const motionOK = useMotionOK();
  const [n, setN] = useState(text.length);

  useEffect(() => {
    if (!active || !motionOK) {
      setN(text.length);
      return;
    }
    setN(0);
    const total = Math.min(2400, Math.max(450, text.length * 8));
    const tick = 32;
    const per = Math.max(1, Math.ceil(text.length / (total / tick)));
    const id = window.setInterval(() => {
      setN((v) => {
        if (v >= text.length) {
          window.clearInterval(id);
          return v;
        }
        return Math.min(text.length, v + per);
      });
    }, tick);
    return () => window.clearInterval(id);
  }, [text, active, motionOK]);

  return { shown: text.slice(0, n), done: n >= text.length };
}
