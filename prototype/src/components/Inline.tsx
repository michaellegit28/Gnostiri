import type { ReactNode } from "react";

/* ─────────────────────────────────────────────────────────────────────────────
   INLINE TEXT
   The small amount of markup the fixtures use inside a line:

     **bold**  `code`  _x / _{xy} (subscript)  ^x / ^{xy} (superscript)
     Unicode superscripts and subscripts (1/λ⁴, H₂O, log₂ n)

   Scripts are set as real <sup> and <sub> in the same font, so the fixtures can
   write the formulae students actually write (dΦ_E/dt, μ₀ I_enc) without
   depending on a fallback font's glyphs.

   The result is one <span>, so a line can be dropped into a flex row, a
   button or a heading without its pieces becoming separate flex items.
   Nothing here touches the DOM directly.
   ──────────────────────────────────────────────────────────────────────────── */

const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁺": "+", "⁻": "−", "ⁿ": "n" };
const SUB: Record<string, string> = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9" };
const SCRIPTS = /([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ₀₁₂₃₄₅₆₇₈₉]+)/;
const MARKUP = /(\*\*[^*]+\*\*|`[^`]+`|_\{[^}]+\}|_[A-Za-z0-9]+|\^\{[^}]+\}|\^[A-Za-z0-9]+)/;

const plain = (part: string, map: Record<string, string>) =>
  Array.from(part)
    .map((c) => map[c] ?? c)
    .join("");

/** Unicode superscripts and subscripts become real scripts; everything else stays text. */
function unicodeScripts(text: string, key: string): ReactNode[] {
  return text.split(SCRIPTS).map((part, i) => {
    if (!part) return null;
    if (SUP[part[0]] !== undefined) return <sup key={`${key}u${i}`}>{plain(part, SUP)}</sup>;
    if (SUB[part[0]] !== undefined) return <sub key={`${key}d${i}`}>{plain(part, SUB)}</sub>;
    return part;
  });
}

function marked(text: string, key: string): ReactNode[] {
  return text.split(MARKUP).map((part, i) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={`${key}b${i}`}>{unicodeScripts(part.slice(2, -2), `${key}b${i}`)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={`${key}c${i}`}>{unicodeScripts(part.slice(1, -1), `${key}c${i}`)}</code>;
    if (part.startsWith("_{")) return <sub key={`${key}s${i}`}>{part.slice(2, -1)}</sub>;
    if (part.startsWith("^{")) return <sup key={`${key}p${i}`}>{part.slice(2, -1)}</sup>;
    if (part.startsWith("_")) return <sub key={`${key}s${i}`}>{part.slice(1)}</sub>;
    if (part.startsWith("^")) return <sup key={`${key}p${i}`}>{part.slice(1)}</sup>;
    return <span key={`${key}t${i}`}>{unicodeScripts(part, `${key}t${i}`)}</span>;
  });
}

/** Bold, code, subscripts and superscripts inside a single line of text. */
export function Inline({ text }: { text: string }) {
  return <span>{marked(text, "")}</span>;
}
