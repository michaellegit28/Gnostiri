import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import { announce } from "./a11y";
import { usePrefersReducedMotion } from "./utils";
import type { CapabilityId, DestId, Moment, NodeState, Stance } from "../data/types";

/* ── App state ──────────────────────────────────────────────────────────────
   Everything a student does in the prototype is kept here and persisted to
   localStorage: the decisions they make on AI proposals, the notes and answers
   they write, the marks they challenge. No network, no account, no production
   data: the fixtures in src/data are the only source of truth.                */

export type Theme = "dark" | "light";
export type DataState = "normal" | "loading" | "empty" | "error";
export type AiState = "ready" | "offline";
export type TextScale = "default" | "large";
export type Decision = "accepted" | "rejected";

/** One entry in the AI activity log: what Gnostiri did, and where to see it. */
export type Activity = {
  id: string;
  at: string;
  dest: DestId;
  cap: CapabilityId;
  title: string;
  detail?: string;
  to?: string;
};

export type TutorStepEntry = { text: string; verdict: "good" | "retry" | "unsure" | "revealed"; note: string };

/** A problem in progress: which step, every attempt, and how far the hint ladder was climbed. */
export type TutorState = {
  current: number;
  attempts: Record<string, TutorStepEntry[]>;
  hints: Record<string, number>;
  solved: boolean;
};

export type State = {
  theme: Theme;
  /** "auto" follows the OS setting; "reduce" forces reduced motion. */
  motion: "auto" | "reduce";
  /** Lite mode: no blur, grain, glow or backdrop filters. */
  lite: boolean;
  textScale: TextScale;
  /** Focus mode: navigation steps back and the atmosphere goes away. */
  focus: boolean;
  /** Prototype controls: force data surfaces, and the AI, into a state. */
  dataState: DataState;
  aiState: AiState;

  /** The division the student was last in, for the front door. */
  lastDest: DestId | null;

  /** Whether the division's extra PDF has been "uploaded". */
  uploaded: Record<DestId, boolean>;

  /** Every accept/reject on an AI proposal, by proposal id. */
  decisions: Record<string, Decision>;
  /** Notes: the student's lines, and the lines added from a suggested gap. */
  noteLines: Record<string, string[]>;
  noteAdded: Record<string, string[]>;
  /** Review cards added to the deck, and edits to a card's two sides. */
  deck: string[];
  cardEdits: Record<string, { front: string; back: string }>;

  /** PDF: highlighted passages by document id. */
  highlights: Record<string, string[]>;

  /** Question Generator: accepted candidates, and edits to a candidate. */
  setQuestions: string[];
  candidateEdits: Record<string, { stem?: string; key?: string }>;

  /** Transcription: corrected lines, the student's own moments, and their edits to the notes. */
  lineEdits: Record<string, string>;
  myMoments: Record<string, Moment[]>;
  lectureNotes: Record<string, string>;

  /** Tutor: the working, the hint level reached per step, and whether it is solved. */
  tutor: Record<string, TutorState>;

  /** Professor: where the lecture is, the depth, and checkpoint answers. */
  professor: Record<
    string,
    { seg: number; depth: "simple" | "standard" | "deep"; answered: Record<string, number>; skipped: string[] }
  >;

  /** Research: the question, excluded sources, overruled stances and the draft. */
  research: Record<string, { question: string; excluded: string[]; stances: Record<string, Stance>; draft: string }>;

  /** Assessments: answers, confidence, flags, the written answer and challenges. */
  assess: Record<
    string,
    {
      answers: Record<string, number>;
      confidence: Record<string, "sure" | "unsure">;
      flagged: string[];
      written: string;
      challenges: Record<string, string>;
      submitted: boolean;
    }
  >;

  /** Knowledge: mastery changed by other workspaces, by node id. */
  mastery: Record<string, { state: NodeState; score: number }>;

  activity: Activity[];
};

const KEY = "gnostiri.proto.v2";

const DEFAULTS: State = {
  theme: "dark",
  motion: "auto",
  lite: false,
  textScale: "default",
  focus: false,
  dataState: "normal",
  aiState: "ready",
  lastDest: null,
  uploaded: { highschool: false, university: false, discovery: false },
  decisions: {},
  noteLines: {},
  noteAdded: {},
  deck: [],
  cardEdits: {},
  highlights: {},
  setQuestions: [],
  candidateEdits: {},
  lineEdits: {},
  myMoments: {},
  lectureNotes: {},
  tutor: {},
  professor: {},
  research: {},
  assess: {},
  mastery: {},
  activity: [],
};

type Action = { type: "update"; fn: (s: State) => State } | { type: "reset" };

function reducer(state: State, action: Action): State {
  if (action.type === "reset") {
    return { ...DEFAULTS, theme: state.theme, motion: state.motion, lite: state.lite, textScale: state.textScale };
  }
  return action.fn(state);
}

function init(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const saved = JSON.parse(raw) as Partial<State>;
    const merged: State = {
      ...DEFAULTS,
      ...saved,
      // Session-only: a reload always starts in the normal state.
      dataState: "normal",
      aiState: "ready",
      focus: false,
    };
    for (const k of Object.keys(DEFAULTS) as (keyof State)[]) {
      const value = merged[k];
      const fallback = DEFAULTS[k];
      if (typeof fallback === "object" && fallback !== null && (typeof value !== "object" || value === null || Array.isArray(value) !== Array.isArray(fallback))) {
        (merged as Record<string, unknown>)[k] = fallback;
      }
    }
    if (merged.theme !== "light" && merged.theme !== "dark") merged.theme = "dark";
    return merged;
  } catch {
    return DEFAULTS;
  }
}

type StoreValue = {
  state: State;
  update: (fn: (s: State) => State) => void;
  setTheme: (value: Theme) => void;
  setMotion: (value: State["motion"]) => void;
  setLite: (value: boolean) => void;
  setTextScale: (value: TextScale) => void;
  setFocus: (value: boolean) => void;
  setDataState: (value: DataState) => void;
  setAiState: (value: AiState) => void;
  decide: (id: string, value: Decision | null, said?: string) => void;
  log: (entry: Omit<Activity, "id" | "at">) => void;
  reset: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, init);

  // Persist everything except the session-only fields.
  useEffect(() => {
    try {
      const { dataState: _d, aiState: _a, focus: _f, ...persist } = state;
      localStorage.setItem(KEY, JSON.stringify(persist));
    } catch {
      /* storage unavailable: the prototype still works, it just forgets */
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", state.theme === "dark" ? "#101B33" : "#F7F9FF");
  }, [state.theme]);

  useEffect(() => {
    // Text size is a root font-size change, so every rem-based measure and
    // every container-query breakpoint scales with it.
    document.documentElement.style.fontSize = state.textScale === "large" ? "112.5%" : "";
    document.documentElement.dataset.textScale = state.textScale;
  }, [state.textScale]);

  // Lite mode and the motion preference are also written to the root so the
  // browser chrome matches, and so a frame without its own attributes (a
  // print, an embed) inherits them. The review frame sets the same attributes
  // on itself for its descendants.
  useEffect(() => {
    document.documentElement.dataset.lite = String(state.lite);
  }, [state.lite]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      document.documentElement.dataset.motion = state.motion === "reduce" || mq.matches ? "reduced" : "full";
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [state.motion]);

  const update = useCallback((fn: (s: State) => State) => dispatch({ type: "update", fn }), []);

  const decide = useCallback(
    (id: string, value: Decision | null, said?: string) => {
      dispatch({ type: "update", fn: (s) => {
        const decisions = { ...s.decisions };
        if (value === null) delete decisions[id];
        else decisions[id] = value;
        return { ...s, decisions };
      } });
      if (said) announce(said);
    },
    [],
  );

  const log = useCallback((entry: Omit<Activity, "id" | "at">) => {
    dispatch({ type: "update", fn: (s) => ({
      ...s,
      activity: [{ ...entry, id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: clock() }, ...s.activity].slice(0, 40),
    }) });
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      update,
      setTheme: (theme) => {
        update((s) => ({ ...s, theme }));
        announce(theme === "dark" ? "Midnight theme" : "Paper theme");
      },
      setMotion: (motion) => {
        update((s) => ({ ...s, motion }));
        announce(motion === "reduce" ? "Reduced motion on" : "Motion follows your system setting");
      },
      setLite: (lite) => {
        update((s) => ({ ...s, lite }));
        announce(lite ? "Lite mode on" : "Lite mode off");
      },
      setTextScale: (textScale) => {
        update((s) => ({ ...s, textScale }));
        announce(textScale === "large" ? "Large text" : "Default text size");
      },
      setFocus: (focus) => {
        update((s) => ({ ...s, focus }));
        announce(focus ? "Focus mode on" : "Focus mode off");
      },
      setDataState: (dataState) => update((s) => ({ ...s, dataState })),
      setAiState: (aiState) => update((s) => ({ ...s, aiState })),
      decide,
      log,
      reset: () => {
        dispatch({ type: "reset" });
        announce("Prototype data reset");
      },
    }),
    [state, update, decide, log],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

/**
 * The production app's motion contract, mirrored: true only when motion is
 * welcome. Use it to gate anything driven from JavaScript (streaming text,
 * count-ups); CSS motion is handled by the reduced-motion rules in base.css.
 */
export function useMotionOK(): boolean {
  const { state } = useStore();
  const osReduced = usePrefersReducedMotion();
  return state.motion === "auto" ? !osReduced : false;
}
