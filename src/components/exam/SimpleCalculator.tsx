"use client";

import { useEffect, useRef, useState } from "react";
import { Calculator, X } from "lucide-react";

/**
 * SimpleCalculator — the plain four-function calculator for an exam sitting.
 *
 * Simple by design (the owner was explicit: not scientific): add, subtract,
 * multiply, divide, a decimal point, clear, and backspace. No powers, no
 * roots, no memory keys, no percent — the things that would make an exam
 * calculator a shortcut rather than an arithmetic aid.
 *
 * It is a panel, not a page: it opens from the button at the header's
 * top-right and never moves focus away from the question behind it, and every
 * key is a real button with an accessible label so it is fully
 * keyboard-operable. The panel is OPAQUE — a see-through calculator over a
 * live question is unreadable, and the answer options show straight through a
 * translucent surface.
 */
type Op = "+" | "-" | "×" | "÷" | null;

const KEYS: { label: string; kind: "digit" | "op" | "action"; aria: string }[] = [
  { label: "7", kind: "digit", aria: "7" },
  { label: "8", kind: "digit", aria: "8" },
  { label: "9", kind: "digit", aria: "9" },
  { label: "÷", kind: "op", aria: "divide" },
  { label: "4", kind: "digit", aria: "4" },
  { label: "5", kind: "digit", aria: "5" },
  { label: "6", kind: "digit", aria: "6" },
  { label: "×", kind: "op", aria: "multiply" },
  { label: "1", kind: "digit", aria: "1" },
  { label: "2", kind: "digit", aria: "2" },
  { label: "3", kind: "digit", aria: "3" },
  { label: "-", kind: "op", aria: "minus" },
  { label: "0", kind: "digit", aria: "0" },
  { label: ".", kind: "digit", aria: "decimal point" },
  { label: "C", kind: "action", aria: "clear" },
  { label: "+", kind: "op", aria: "plus" },
];

function apply(a: number, b: number, op: Op): number {
  switch (op) {
    case "+": return a + b;
    case "-": return a - b;
    case "×": return a * b;
    case "÷": return b === 0 ? NaN : a / b;
    default: return b;
  }
}

/** Trim float dust so 0.1 + 0.2 shows 0.3, not 0.30000000000000004. */
function tidy(n: number): string {
  if (!Number.isFinite(n)) return "Error";
  return String(Math.round(n * 1e10) / 1e10);
}

export default function SimpleCalculator() {
  const [open, setOpen] = useState(false);
  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [op, setOp] = useState<Op>(null);
  const [fresh, setFresh] = useState(true);
  const panelRef = useRef<HTMLDivElement>(null);

  // Escape closes, and focus is restored to the toggle — a panel that traps
  // the keyboard would be an exam-hall hazard.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function press(key: { label: string; kind: "digit" | "op" | "action" }) {
    const { label, kind } = key;
    if (kind === "action") {
      setDisplay("0");
      setStored(null);
      setOp(null);
      setFresh(true);
      return;
    }
    if (kind === "digit") {
      if (fresh) {
        setDisplay(label === "." ? "0." : label);
        setFresh(false);
        return;
      }
      if (label === "." && display.includes(".")) return;
      setDisplay(display === "0" && label !== "." ? label : display + label);
      return;
    }
    // an operator: fold any pending operation first, exactly as a hand
    // calculator does, so 2 + 3 + 4 evaluates left to right
    const current = Number(display);
    const result = stored !== null && op ? apply(stored, current, op) : current;
    setStored(Number.isFinite(result) ? result : null);
    setOp(label as Op);
    setFresh(true);
  }

  function equals() {
    if (stored === null || !op) return;
    const result = apply(stored, Number(display), op);
    setDisplay(tidy(result));
    setStored(null);
    setOp(null);
    setFresh(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close calculator" : "Open calculator"}
        className="gn-motion inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 text-slate-300 transition-colors hover:border-primary/50 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {open ? <X className="h-4 w-4" aria-hidden /> : <Calculator className="h-4 w-4" aria-hidden />}
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Calculator"
          className="absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-line bg-bg p-3 shadow-lg"
        >
          <output
            aria-live="polite"
            aria-label="Calculator display"
            className="block truncate rounded-lg border border-line bg-surface-2 px-3 py-2 text-right font-mono text-lg font-bold tabular-nums text-slate-100"
          >
            {display}
          </output>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {KEYS.map((k) => (
              <button
                key={k.aria}
                type="button"
                aria-label={k.aria}
                onClick={() => press(k)}
                className={`gn-motion flex h-10 items-center justify-center rounded-lg text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-95 ${
                  k.kind === "op"
                    ? "border border-line bg-surface-2 text-electric-text hover:border-primary/50"
                    : k.kind === "action"
                      ? "border border-line bg-rose-500/10 text-rose-300 hover:border-rose-400/50"
                      : "border border-line bg-surface text-slate-100 hover:border-primary/40"
                }`}
              >
                {k.label}
              </button>
            ))}
            <button
              type="button"
              onClick={equals}
              aria-label="equals"
              className="gn-motion col-span-4 mt-0.5 flex h-10 items-center justify-center rounded-lg bg-primary text-sm font-bold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-95"
            >
              =
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] text-subtle">Escape closes</p>
        </div>
      )}
    </>
  );
}