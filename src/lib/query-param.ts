"use client";

import { useEffect, useState } from "react";

/**
 * Read one query parameter, after mount.
 *
 * Why this exists instead of `the search hook`: in a *client component* that
 * Next.js statically prerenders, `the search hook` makes the framework
 * render the **Suspense fallback on the server** — so the page's HTML contains
 * a loading shell and nothing else. That is silent: the route still returns
 * HTTP 200, the build still succeeds, every contract test still reads the
 * source and passes. The page simply has no form in it.
 *
 * Three pages in this app had it: /tutor, /login and /pricing. The login form
 * and the paywall were both invisible to anyone without JavaScript and to
 * everyone on first paint — the worst possible place for it, since those are
 * the two pages that convert a visitor into a student.
 *
 * Reading the parameter after mount keeps the full page in the server HTML and
 * costs one tick of latency on a value that only ever arrives from a redirect
 * the user has already completed.
 */
export function useQueryParam(name: string): string | null {
  const [value, setValue] = useState<string | null>(null);

  useEffect(() => {
    // Live in the effect so the value re-reads if the user hits back/forward
    // onto a different query string without a remount.
    const read = () => new URLSearchParams(window.location.search).get(name);
    setValue(read());
    const onPop = () => setValue(read());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [name]);

  return value;
}