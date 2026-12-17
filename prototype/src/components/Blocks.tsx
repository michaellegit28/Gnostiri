import type { Block, DiagramId } from "../data/types";
import { Inline } from "./Inline";
import { cn } from "../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   BLOCKS
   One block format for everything Gnostiri writes on a board, in a summary or
   in an answer. A block is data; this file is the only place that knows how a
   block looks, so the Professor's board, the PDF summary and a Tutor note all
   render the same way.
   ──────────────────────────────────────────────────────────────────────────── */

export function Blocks({ blocks, className, scholar = true }: { blocks: Block[]; className?: string; scholar?: boolean }) {
  return (
    <div className={cn(scholar ? "scholar" : "prose", className)}>
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.t) {
    case "p":
      return (
        <p>
          <Inline text={block.text} />
        </p>
      );
    case "h":
      return <h3 className="mb-2 mt-4 text-scholar-lg text-ink first:mt-0"><Inline text={block.text} /></h3>;
    case "list":
      return (
        <ul>
          {block.items.map((it, i) => (
            <li key={i}>
              <Inline text={it} />
            </li>
          ))}
        </ul>
      );
    case "formula":
      return (
        <figure className="my-4 rounded-sm border border-line bg-bg px-4 py-3">
          <p className="font-display text-title font-semibold tracking-tight text-ink">
            <Inline text={block.text} />
          </p>
          {block.note && <figcaption className="mt-1 font-sans text-caption text-subtle">{block.note}</figcaption>}
        </figure>
      );
    case "steps":
      return (
        <div className="my-4">
          <p className="mb-2 font-sans text-body-sm font-medium text-muted">{block.title}</p>
          <ol className="space-y-1.5">
            {block.items.map((it, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-line-strong font-mono text-[11px] text-muted" aria-hidden>
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <Inline text={it} />
                </span>
              </li>
            ))}
          </ol>
        </div>
      );
    case "callout": {
      const tone =
        block.kind === "insight"
          ? "ai-edge bg-gold/5"
          : block.kind === "warning"
            ? "border-l-2 border-warning bg-warning/5"
            : "border-l-2 border-line-strong bg-surface-2/60";
      return (
        <aside className={cn("my-4 rounded-r-sm px-4 py-3", tone)}>
          <p className={cn("font-sans text-body-sm font-semibold", block.kind === "insight" ? "text-gold-text" : block.kind === "warning" ? "text-warning-text" : "text-ink")}>
            {block.kind === "insight" ? "Insight" : block.kind === "warning" ? "Watch out" : "Note"} · <Inline text={block.title} />
          </p>
          <p className="mt-1 text-body">
            <Inline text={block.text} />
          </p>
        </aside>
      );
    }
    case "compare":
      return (
        <div className="my-4 grid gap-3 @tablet:grid-cols-2">
          {[block.left, block.right].map((side, i) => (
            <div key={i} className="rounded-sm border border-line bg-bg px-4 py-3">
              <p className="font-sans text-body-sm font-semibold text-ink">{side.title}</p>
              <ul className="mt-1.5 space-y-1 text-body-sm">
                {side.items.map((it, j) => (
                  <li key={j} className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-subtle" aria-hidden />
                    <span>
                      <Inline text={it} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      );
    case "diagram":
      return <Diagram id={block.id} caption={block.caption} />;
  }
}

/* ── Diagrams ───────────────────────────────────────────────────────────────
   Four line drawings, in the product's ink. A diagram is an image with a
   caption, so it carries its own description; the caption is always visible.  */

const INK = "rgb(var(--text))";
const MUTED = "rgb(var(--text-subtle))";
const LINE = "rgb(var(--border-strong))";
const ACCENT = "rgb(var(--accent))";
const GOLD = "rgb(var(--gold))";
const FILL = "rgb(var(--surface-2))";

export function Diagram({ id, caption, className }: { id: DiagramId; caption: string; className?: string }) {
  return (
    <figure className={cn("my-4 rounded-sm border border-line bg-bg px-3 py-3", className)}>
      <svg viewBox="0 0 360 180" role="img" aria-label={caption} className="h-auto w-full">
        {id === "coil" && <Coil />}
        {id === "capacitor" && <Capacitor />}
        {id === "harmonics" && <Harmonics />}
        {id === "scatter" && <Scatter />}
      </svg>
      <figcaption className="mt-2 text-center font-sans text-caption text-subtle">{caption}</figcaption>
    </figure>
  );
}

function Coil() {
  return (
    <g fontFamily="var(--font-mono)" fontSize="10" fill={MUTED}>
      {/* The magnet, moving right. */}
      <rect x="18" y="70" width="52" height="40" fill={FILL} stroke={LINE} />
      <rect x="70" y="70" width="52" height="40" fill={ACCENT} fillOpacity="0.25" stroke={LINE} />
      <text x="44" y="94" textAnchor="middle" fill={MUTED}>S</text>
      <text x="96" y="94" textAnchor="middle" fill={INK}>N</text>
      <path d="M28 56h56m-8-6 8 6-8 6" stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="56" y="44" textAnchor="middle">motion</text>
      {/* The coil. */}
      {[168, 184, 200, 216, 232, 248].map((x) => (
        <ellipse key={x} cx={x} cy="90" rx="9" ry="40" fill="none" stroke={INK} strokeWidth="1.6" />
      ))}
      {/* Wires to the galvanometer. */}
      <path d="M168 130v18h128M248 50V34h48v76" stroke={LINE} strokeWidth="1.4" fill="none" />
      <circle cx="316" cy="130" r="22" fill={FILL} stroke={INK} strokeWidth="1.6" />
      <text x="316" y="126" textAnchor="middle" fill={MUTED}>G</text>
      <path d="M316 140l9-16" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <text x="208" y="166" textAnchor="middle">coil</text>
      <text x="316" y="166" textAnchor="middle">galvanometer</text>
    </g>
  );
}

function Capacitor() {
  return (
    <g fontFamily="var(--font-mono)" fontSize="10" fill={MUTED}>
      {/* Wires and the current. */}
      <path d="M20 90h120M220 90h120" stroke={LINE} strokeWidth="1.4" />
      <path d="M52 82h30m-8-6 8 6-8 6" stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="66" y="72" textAnchor="middle" fill={INK}>I</text>
      {/* The plates, seen in perspective. */}
      <ellipse cx="140" cy="90" rx="14" ry="58" fill={FILL} stroke={INK} strokeWidth="1.6" />
      <ellipse cx="220" cy="90" rx="14" ry="58" fill={FILL} stroke={INK} strokeWidth="1.6" />
      <text x="118" y="34" textAnchor="middle">+</text>
      <text x="242" y="34" textAnchor="middle">−</text>
      {/* The field between them. */}
      {[-40, -20, 0, 20, 40].map((dy) => (
        <path key={dy} d={`M156 ${90 + dy}h46m-7-4 7 4-7 4`} stroke={ACCENT} strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {/* The loop of radius r. */}
      <ellipse cx="180" cy="90" rx="11" ry="30" fill="none" stroke={GOLD} strokeWidth="1.8" strokeDasharray="4 4" />
      <path d="M180 90v30" stroke={GOLD} strokeWidth="1.2" />
      <text x="180" y="140" textAnchor="middle" fill={GOLD}>r</text>
      <text x="180" y="172" textAnchor="middle">loop between the plates</text>
    </g>
  );
}

function Harmonics() {
  const wave = (cy: number, n: number) => {
    const pts: string[] = [];
    for (let x = 70; x <= 310; x += 4) {
      const u = (x - 70) / 240;
      const y = cy - Math.sin(u * Math.PI * n) * 20;
      pts.push(`${x === 70 ? "M" : "L"}${x} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
  };
  return (
    <g fontFamily="var(--font-mono)" fontSize="10" fill={MUTED}>
      {[1, 2, 3].map((n, i) => {
        const cy = 38 + i * 52;
        return (
          <g key={n}>
            <path d={`M70 ${cy}h240`} stroke={LINE} strokeWidth="1" strokeDasharray="2 4" />
            <path d={wave(cy, n)} stroke={i === 0 ? INK : ACCENT} strokeWidth="1.8" fill="none" />
            <circle cx="70" cy={cy} r="3" fill={INK} />
            <circle cx="310" cy={cy} r="3" fill={INK} />
            <text x="30" y={cy + 4} textAnchor="middle" fill={INK}>n = {n}</text>
          </g>
        );
      })}
    </g>
  );
}

function Scatter() {
  // Relative scattering ∝ 1/λ⁴, normalised to 400 nm.
  const x = (nm: number) => 50 + ((nm - 400) / 300) * 290;
  const y = (nm: number) => 150 - Math.pow(400 / nm, 4) * 120;
  const pts: string[] = [];
  for (let nm = 400; nm <= 700; nm += 10) pts.push(`${nm === 400 ? "M" : "L"}${x(nm).toFixed(1)} ${y(nm).toFixed(1)}`);
  return (
    <g fontFamily="var(--font-mono)" fontSize="10" fill={MUTED}>
      <path d="M50 150h300M50 150V20" stroke={LINE} strokeWidth="1.4" fill="none" />
      <path d={pts.join(" ")} stroke={ACCENT} strokeWidth="2" fill="none" />
      {[450, 550, 700].map((nm) => (
        <g key={nm}>
          <path d={`M${x(nm)} 150v-5`} stroke={LINE} strokeWidth="1.2" />
          <circle cx={x(nm)} cy={y(nm)} r="3" fill={GOLD} />
        </g>
      ))}
      <text x={x(450)} y="166" textAnchor="middle">450</text>
      <text x={x(550)} y="166" textAnchor="middle">550</text>
      <text x={x(700)} y="166" textAnchor="middle">700</text>
      <text x="345" y="178" textAnchor="end">wavelength (nm)</text>
      <text x="56" y="30">scattered ∝ 1/λ⁴</text>
    </g>
  );
}
