import type { ReactNode } from "react";

/* ─────────────────────────────────────────────────────────────────────────────
   RICH TEXT
   A very small Markdown renderer: paragraphs, bullet and numbered lists, bold
   and inline code. The lesson and library fixtures use only these, so the
   prototype needs nothing more, and nothing here touches the DOM directly.

   Unicode superscripts and subscripts (1/λ⁴, H₂O, log₂ n) are set as real
   <sup> and <sub> in the same font, so the fixtures can use the characters
   students actually write without depending on a fallback font's glyphs.
   ──────────────────────────────────────────────────────────────────────────── */

const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁺": "+", "⁻": "−", "ⁿ": "n" };
const SUB: Record<string, string> = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9" };
const SCRIPTS = /([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ₀₁₂₃₄₅₆₇₈₉]+)/;

function scripts(text: string, key: string): ReactNode[] {
  return text.split(SCRIPTS).map((part, i) => {
    if (!part) return null;
    const sup = SUP[part[0]] !== undefined;
    const map = sup ? SUP : SUB;
    const plain = Array.from(part)
      .map((c) => map[c] ?? c)
      .join("");
    return sup ? (
      <sup key={`${key}-${i}`}>{plain}</sup>
    ) : (
      <sub key={`${key}-${i}`}>{plain}</sub>
    );
  });
}

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{scripts(part.slice(2, -2), `b${i}`)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i}>{scripts(part.slice(1, -1), `c${i}`)}</code>;
    return <span key={i}>{scripts(part, `t${i}`)}</span>;
  });
}

/** Bold, code, superscripts and subscripts inside a single line of text. */
export function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>;
}

/** A block of text with paragraphs and lists. */
export function Rich({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, bi) => {
        const lines = block.split("\n");
        if (lines.every((l) => /^- /.test(l))) {
          return (
            <ul key={bi}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.slice(2))}</li>
              ))}
            </ul>
          );
        }
        if (lines.every((l) => /^\d+\. /.test(l))) {
          return (
            <ol key={bi}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\d+\. /, ""))}</li>
              ))}
            </ol>
          );
        }
        return <p key={bi}>{inline(block)}</p>;
      })}
    </>
  );
}
