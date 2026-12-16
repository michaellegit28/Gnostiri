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

/* ── App state ──────────────────────────────────────────────────────────────
   Everything a student does in the prototype (saving a book, joining a group,
   finishing a lesson, registering for a hall, earning league points) is kept
   here and persisted to localStorage. No network, no account, no production
   data: the fixtures in src/data are the only source of truth.                 */

export type Theme = "dark" | "light";
export type DataState = "normal" | "loading" | "empty" | "error";
export type TextScale = "default" | "large";

export type Note = { id: string; text: string; source: string; at: string };

export type State = {
  theme: Theme;
  /** "auto" follows the OS setting; "reduce" forces reduced motion. */
  motion: "auto" | "reduce";
  /** Lite mode: no blur, grain, glow or backdrop filters. */
  lite: boolean;
  textScale: TextScale;
  /** Prototype control: forces data surfaces into a loading, empty or error state. */
  dataState: DataState;
  tutorOpen: boolean;
  saved: string[];
  flagged: string[];
  completed: string[];
  registered: string[];
  joined: string[];
  requested: string[];
  read: string[];
  dismissed: string[];
  notes: Note[];
  points: number;
  bests: Record<string, number>;
  sprintBest: number;
};

const KEY = "gnostiri.proto.v1";

const DEFAULTS: State = {
  theme: "dark",
  motion: "auto",
  lite: false,
  textScale: "default",
  dataState: "normal",
  tutorOpen: false,
  saved: ["lib-phy-notes", "open-uphys2"],
  flagged: [],
  completed: ["phy204-1", "phy204-2", "csc201-1", "csc201-2", "sky-blue-1"],
  registered: [],
  joined: ["grp-phy"],
  requested: [],
  read: ["lib-phy-notes"],
  dismissed: [],
  notes: [],
  points: 2_460,
  bests: { speed: 310, mastery: 760 },
  sprintBest: 0,
};

type ListKey = "saved" | "flagged" | "completed" | "registered" | "joined" | "requested" | "dismissed";

type Action =
  | { type: "theme"; value: Theme }
  | { type: "motion"; value: State["motion"] }
  | { type: "lite"; value: boolean }
  | { type: "textScale"; value: TextScale }
  | { type: "dataState"; value: DataState }
  | { type: "tutor"; open: boolean }
  | { type: "toggle"; list: ListKey; id: string }
  | { type: "read"; id: string }
  | { type: "note"; text: string; source: string }
  | { type: "removeNote"; id: string }
  | { type: "result"; cupId: string; score: number; points: number }
  | { type: "sprint"; score: number }
  | { type: "reset" };

function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "theme":
      return { ...state, theme: action.value };
    case "motion":
      return { ...state, motion: action.value };
    case "lite":
      return { ...state, lite: action.value };
    case "textScale":
      return { ...state, textScale: action.value };
    case "dataState":
      return { ...state, dataState: action.value };
    case "tutor":
      return { ...state, tutorOpen: action.open };
    case "toggle":
      return { ...state, [action.list]: toggle(state[action.list], action.id) };
    case "read":
      return { ...state, read: [action.id, ...state.read.filter((x) => x !== action.id)] };
    case "note":
      return {
        ...state,
        notes: [
          {
            id: `note-${Date.now()}`,
            text: action.text,
            source: action.source,
            at: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
          },
          ...state.notes,
        ],
      };
    case "removeNote":
      return { ...state, notes: state.notes.filter((n) => n.id !== action.id) };
    case "result":
      return {
        ...state,
        points: state.points + action.points,
        bests: {
          ...state.bests,
          [action.cupId]: Math.max(state.bests[action.cupId] ?? 0, action.score),
        },
      };
    case "sprint":
      return { ...state, sprintBest: Math.max(state.sprintBest, action.score) };
    case "reset":
      return { ...DEFAULTS, theme: state.theme, motion: state.motion, lite: state.lite, textScale: state.textScale };
    default:
      return state;
  }
}

function init(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const saved = JSON.parse(raw) as Partial<State>;
    const arrays: ListKey[] = ["saved", "flagged", "completed", "registered", "joined", "requested", "dismissed"];
    const merged: State = { ...DEFAULTS, ...saved, dataState: "normal", tutorOpen: false };
    for (const k of arrays) if (!Array.isArray(merged[k])) merged[k] = DEFAULTS[k];
    if (merged.theme !== "light" && merged.theme !== "dark") merged.theme = "dark";
    return merged;
  } catch {
    return DEFAULTS;
  }
}

type StoreValue = {
  state: State;
  setTheme: (value: Theme) => void;
  setMotion: (value: State["motion"]) => void;
  setLite: (value: boolean) => void;
  setTextScale: (value: TextScale) => void;
  setDataState: (value: DataState) => void;
  setTutor: (open: boolean) => void;
  toggle: (list: ListKey, id: string, said?: string) => void;
  markRead: (id: string) => void;
  addNote: (text: string, source: string) => void;
  removeNote: (id: string) => void;
  recordResult: (cupId: string, score: number, points: number) => void;
  recordSprint: (score: number) => void;
  reset: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, init);

  // Persist everything except the two session-only fields.
  useEffect(() => {
    try {
      const { dataState: _d, tutorOpen: _t, ...persist } = state;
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
  // browser chrome (scrollbars, the theme-color meta tag) matches, and so a
  // frame without its own attributes (a print, an embed) inherits them. The
  // review frame sets the same attributes on itself for its descendants.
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

  const toggle = useCallback(
    (list: ListKey, id: string, said?: string) => {
      dispatch({ type: "toggle", list, id });
      if (said) announce(said);
    },
    [],
  );

  const value = useMemo<StoreValue>(
    () => ({
      state,
      setTheme: (theme) => {
        dispatch({ type: "theme", value: theme });
        announce(theme === "dark" ? "Night Scholar theme" : "Paper theme");
      },
      setMotion: (motion) => {
        dispatch({ type: "motion", value: motion });
        announce(motion === "reduce" ? "Reduced motion on" : "Motion follows your system setting");
      },
      setLite: (lite) => {
        dispatch({ type: "lite", value: lite });
        announce(lite ? "Lite mode on" : "Lite mode off");
      },
      setTextScale: (textScale) => {
        dispatch({ type: "textScale", value: textScale });
        announce(textScale === "large" ? "Large text" : "Default text size");
      },
      setDataState: (dataState) => dispatch({ type: "dataState", value: dataState }),
      setTutor: (open) => dispatch({ type: "tutor", open }),
      toggle,
      markRead: (id) => dispatch({ type: "read", id }),
      addNote: (text, source) => {
        dispatch({ type: "note", text, source });
        announce("Saved to your notes");
      },
      removeNote: (id) => dispatch({ type: "removeNote", id }),
      recordResult: (cupId, score, points) => dispatch({ type: "result", cupId, score, points }),
      recordSprint: (score) => dispatch({ type: "sprint", score }),
      reset: () => {
        dispatch({ type: "reset" });
        announce("Prototype data reset");
      },
    }),
    [state, toggle],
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
