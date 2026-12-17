import { MapPin } from "lucide-react";
import { cn } from "../../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   PROVENANCE
   Where a claim came from, shown where the claim is. A citation is a control,
   not a footnote: it takes the reader to the passage. Nothing Gnostiri writes
   appears without one of these, or an explicit statement that there is none.
   ──────────────────────────────────────────────────────────────────────────── */

const CITE =
  "inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded-full border border-gold/40 bg-gold/10 px-1 align-baseline font-mono text-[11px] font-medium leading-none text-gold-text transition-colors hover:bg-gold/20";

export function Cite({ n, label, onClick }: { n: number; label?: string; onClick?: () => void }) {
  const name = label ? `Source ${n}: ${label}` : `Source ${n}`;
  if (!onClick) return <span className={CITE} title={name}>{`[${n}]`}</span>;
  return (
    <button type="button" onClick={onClick} aria-label={name} title={name} className={CITE}>
      {`[${n}]`}
    </button>
  );
}

/** Text with [n] markers rendered as citation chips. */
export function Cited({ text, onCite, label }: { text: string; onCite?: (n: number) => void; label?: (n: number) => string }) {
  return (
    <>
      {text.split(/(\[\d+\])/g).map((part, i) => {
        const m = part.match(/^\[(\d+)\]$/);
        if (!m) return <span key={i}>{part}</span>;
        const n = Number(m[1]);
        return <Cite key={i} n={n} label={label?.(n)} onClick={onCite ? () => onCite(n) : undefined} />;
      })}
    </>
  );
}

/** "p. 3 · Faraday's law": a jump to the passage, in the reader's own terms. */
export function Anchor({ text, onClick, className }: { text: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 text-caption text-muted transition-colors hover:border-line-strong hover:text-ink @laptop:min-h-[28px]",
        className,
      )}
    >
      <MapPin className="h-3 w-3 shrink-0 text-gold" aria-hidden />
      {text}
    </button>
  );
}

/** The byline on anything Gnostiri authored. */
export function Byline({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-1.5 text-caption text-subtle", className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
      <span>Gnostiri</span>
      {children && <span>· {children}</span>}
    </p>
  );
}
