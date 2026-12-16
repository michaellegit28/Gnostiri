import Link from "next/link";
import { MARKS, ACTIVE_MARK } from "@/components/brand/Logo";
import { BRAND_GOLD, BRAND_NAVY, BRAND_CREAM } from "@/components/brand/Logo";
import GradientText from "@/components/bits/GradientText";
import GlowPanel from "@/components/ui/GlowPanel";

export const metadata = {
  title: "Brand — Gnostiri",
  description: "The Gnostiri mark: the deployed image and its vector alternates, at the sizes they are actually used.",
};

/**
 * Brand — the mark at its real sizes, in both themes, plus what the choice
 * actually means. A logo is a taste decision, so this page exists to make it
 * with your eyes: every direction at 16 (a tab), 24, 32, 48 and 96 (a hero),
 * on the dark and the light ground.
 *
 * The deployed mark is one constant in marks.tsx — switching is a one-word
 * change and a redeploy, so nothing here is a commitment. The image direction
 * is the exception in one respect: its tab and app icons are rendered from the
 * master (tools/build-brand-assets.mjs), so they follow the image, not the
 * constant.
 */

const SIZES = [16, 24, 32, 48, 96];
const GROUNDS = [
  { label: "Midnight (the default dark)", style: { background: BRAND_NAVY } },
  { label: "Cream (print / light art)", style: { background: BRAND_CREAM } },
];

export default function BrandPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-electric-text">Brand</p>
      <h1 className="mt-3 font-serif text-4xl font-bold tracking-tight text-ink md:text-5xl">
        The mark, at the sizes it is{" "}
        <GradientText colors={["rgb(var(--electric-text))", "rgb(var(--gold-text))", "rgb(var(--cyan-text))"]} animationSpeed={10}>
          actually used
        </GradientText>
      </h1>
      <p className="mt-4 max-w-xl text-muted">
        The deployed mark is the black hole image, seated on a dark tile so it reads on every ground. Three
        hand-built vector directions stay as alternates. <strong className="text-ink">{MARKS[ACTIVE_MARK].name}</strong>{" "}
        is deployed today.
      </p>

      <div className="mt-10 space-y-8">
        {Object.entries(MARKS).map(([id, mark]) => {
          const Mark = mark.component;
          const active = id === ACTIVE_MARK;
          return (
            <GlowPanel key={id} className={active ? "" : "opacity-90"}>
              <section className="p-6" aria-labelledby={`mark-${id}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id={`mark-${id}`} className="font-serif text-2xl font-bold text-ink">
                    {mark.name}
                    {active && (
                      <span className="ml-2 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 align-middle text-[10px] font-semibold uppercase tracking-[0.16em] text-electric-text">
                        live
                      </span>
                    )}
                  </h2>
                  <code className="rounded-lg border border-line bg-bg px-2.5 py-1 text-xs text-muted">{id}</code>
                </div>
                <p className="mt-2 max-w-xl text-sm text-muted">{mark.note}</p>

                <div className="mt-6 space-y-4">
                  {GROUNDS.map((ground) => (
                    <div key={ground.label}>
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">{ground.label}</p>
                      <div className="flex flex-wrap items-end gap-6 rounded-2xl p-5" style={ground.style}>
                        {SIZES.map((size) => (
                          <span key={size} className="flex flex-col items-center gap-2">
                            <Mark size={size} />
                            <span className="text-[9px] font-medium text-white/50" style={{ color: ground.label.includes("Cream") ? BRAND_NAVY : undefined }}>
                              {size}px
                            </span>
                          </span>
                        ))}
                        <span className="mb-1 flex items-center gap-2.5">
                          <Mark size={40} />
                          <span className="font-serif text-2xl font-bold tracking-tight" style={{ color: ground.label.includes("Cream") ? BRAND_NAVY : "#FFFFFF" }}>
                            Gnostiri
                          </span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-xs text-subtle">
                  The 16px row is the browser tab and the smallest an icon ever renders — if a mark reads there, it reads
                  everywhere.
                </p>
              </section>
            </GlowPanel>
          );
        })}
      </div>

      <div className="mt-10 rounded-2xl border border-line bg-surface/40 p-5">
        <p className="text-sm font-semibold text-ink">To change it</p>
        <p className="mt-1 text-sm text-muted">
          One constant — <code className="rounded bg-bg px-1.5 py-0.5 text-xs">ACTIVE_MARK</code> in{" "}
          <code className="rounded bg-bg px-1.5 py-0.5 text-xs">src/components/brand/marks.tsx</code> — moves the header,
          the login page and every surface at once. The tab and app icons are rendered from the image&apos;s master by{" "}
          <code className="rounded bg-bg px-1.5 py-0.5 text-xs">tools/build-brand-assets.mjs</code>, so they follow the
          image rather than the constant.
        </p>
        <Link href="/settings" className="gn-motion mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-line px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          Back to settings
        </Link>
      </div>
    </main>
  );
}