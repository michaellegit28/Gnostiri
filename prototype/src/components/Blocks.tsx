import { Info, Lightbulb, TriangleAlert } from "lucide-react";
import type { Block } from "../data/types";
import { cn } from "../lib/utils";
import { Inline } from "./Rich";

/* ─────────────────────────────────────────────────────────────────────────────
   BLOCKS
   Renders the lesson and library body format: paragraphs, headings, lists,
   formulas, worked examples and callouts. One component, so a lesson, a topic
   and a library excerpt are typeset identically.
   ──────────────────────────────────────────────────────────────────────────── */

const CALLOUT = {
  insight: { icon: Lightbulb, cls: "border-gold/30 bg-gold/10", iconCls: "text-gold-text" },
  note: { icon: Info, cls: "border-line bg-surface-2", iconCls: "text-muted" },
  warning: { icon: TriangleAlert, cls: "border-warning/30 bg-warning/10", iconCls: "text-warning-text" },
} as const;

export function Blocks({ blocks, className }: { blocks: Block[]; className?: string }) {
  return (
    <div className={cn("prose-meridian", className)}>
      {blocks.map((block, i) => {
        switch (block.t) {
          case "p":
            return (
              <p key={i}>
                <Inline text={block.text} />
              </p>
            );
          case "h":
            return (
              <h3 key={i} className="mb-3 mt-8 text-title text-ink first:mt-0">
                {block.text}
              </h3>
            );
          case "list":
            return (
              <ul key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Inline text={item} />
                  </li>
                ))}
              </ul>
            );
          case "formula":
            return (
              <figure key={i} className="my-6 rounded-sm border border-line bg-surface-2 px-4 py-4 text-center">
                <p className="font-mono text-body-lg text-ink">
                  <Inline text={block.text} />
                </p>
                {block.note && (
                  <figcaption className="mt-2 text-caption text-muted">
                    <Inline text={block.note} />
                  </figcaption>
                )}
              </figure>
            );
          case "example":
            return (
              <section
                key={i}
                className="my-6 rounded-sm border border-line bg-surface p-4 @tablet:p-5"
                aria-label={`Worked example: ${block.title}`}
              >
                <p className="eyebrow mb-2">Worked example</p>
                <h4 className="text-body font-semibold text-ink">{block.title}</h4>
                <ol className="mt-3 space-y-2">
                  {block.steps.map((step, j) => (
                    <li key={j} className="flex gap-3 text-body-sm text-muted">
                      <span className="font-mono text-caption text-subtle" aria-hidden>
                        {j + 1}
                      </span>
                      <span>
                        <Inline text={step} />
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 border-t border-line pt-3 text-body-sm text-ink">
                  <span className="text-muted">Answer: </span>
                  <Inline text={block.answer} />
                </p>
              </section>
            );
          case "callout": {
            const c = CALLOUT[block.kind];
            const Icon = c.icon;
            return (
              <aside key={i} className={cn("my-6 flex gap-3 rounded-sm border p-4", c.cls)}>
                <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", c.iconCls)} aria-hidden />
                <div className="min-w-0">
                  <p className="text-body-sm font-semibold text-ink">{block.title}</p>
                  <p className="mt-1 text-body-sm text-muted">
                    <Inline text={block.text} />
                  </p>
                </div>
              </aside>
            );
          }
        }
      })}
    </div>
  );
}
