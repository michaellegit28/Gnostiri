"use client";

/**
 * global-error — the outermost boundary.
 *
 * `src/app/error.tsx` sits INSIDE the root layout, so it can never catch a throw
 * in the layout itself. This file is the only boundary that can. It therefore has
 * to replace the whole document — <html> and <body> included — because the layout
 * that would normally supply them is the thing that just failed.
 *
 * It must set its own `data-theme`: the root layout sets it (from the stored
 * theme), and it is dead, so without this the page would render with no tokens
 * at all. "Midnight Scholar" is the app's own dark default.
 *
 * Never leaks `error.message` or `error.stack` — those can carry query strings,
 * URLs and internal detail. A digest is the support reference instead.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" data-theme="midnight-scholar">
      <body className="min-h-screen bg-transparent text-slate-100">
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-6 py-24 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-electric-text">
            Something went wrong
          </p>
          <h1 className="mt-4 font-serif text-3xl font-bold md:text-4xl">
            Gnostiri couldn&rsquo;t load.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted md:text-base">
            The page shell itself failed, so there is nothing to retry inside it. Reloading
            usually clears it.
          </p>
          {error?.digest && (
            <p className="mt-4 font-mono text-xs text-subtle">Reference: {error.digest}</p>
          )}
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Try again
            </button>
            <a
              href="/"
              className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-line-strong px-8 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-400 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Back to home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}