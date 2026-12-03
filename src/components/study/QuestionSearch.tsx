"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { LearningDomain } from "@/lib/learning-domain";
import { domainLabel } from "@/lib/learning-domain";

/**
 * Question search across the bank — the hub's first element. Lane-scoped: it
 * asks for the session's domain only, so a High School student never sees
 * University questions. Results are capped and the empty state is honest.
 */

interface Hit {
  id: string;
  type: string;
  questionText: string;
  topicTitle: string;
  subjectTitle: string | null;
  href: string;
}

export default function QuestionSearch({ domain }: { domain: LearningDomain }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [capped, setCapped] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const needle = q.trim();
    if (needle.length < 2) {
      setHits(null);
      setError("");
      return;
    }
    setBusy(true);
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/questions/search?q=${encodeURIComponent(needle)}&domain=${domain}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          setError(typeof data.error === "string" ? data.error : "Search is unavailable right now");
          setHits([]);
          return;
        }
        setHits(Array.isArray(data.results) ? data.results : []);
        setCapped(Boolean(data.capped));
        setError("");
      } catch {
        setError("Search is unavailable right now. Check your connection.");
        setHits([]);
      } finally {
        setBusy(false);
      }
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q, domain]);

  return (
    <section aria-labelledby="question-search-heading" className="space-y-3">
      <h2 id="question-search-heading" className="sr-only">
        Search questions across your {domainLabel(domain)} bank
      </h2>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          aria-label={`Search ${domainLabel(domain)} questions`}
          className="min-h-[48px] w-full rounded-xl border border-line bg-bg pl-10 pr-3 text-base text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-sm"
        />
        {/* The hint is an overlay, not a placeholder, so the example can drop
            below sm where it never fit. text-base on mobile keeps iOS from
            zooming the page on focus. */}
        {!q && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-10 right-3 flex items-center overflow-hidden whitespace-nowrap text-base text-subtle sm:text-sm"
          >
            Search {domainLabel(domain)} questions
            <span className="hidden sm:inline">&nbsp;— try “photosynthesis”</span>
          </span>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-danger">{error}</p>
      ) : busy ? (
        <p role="status" className="text-sm text-muted">Searching…</p>
      ) : hits && hits.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs text-muted">
            {hits.length} question{hits.length === 1 ? "" : "s"}
            {capped ? " · showing the first 20 — refine your search" : ""}
          </p>
          <ul className="space-y-2">
            {hits.map((hit) => (
              <li key={hit.id}>
                <Link
                  href={hit.href}
                  className="gn-card block rounded-xl border border-line p-3 transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <p className="line-clamp-2 text-sm font-semibold text-ink">{hit.questionText}</p>
                  <p className="mt-1 text-xs text-muted">
                    {hit.subjectTitle ? `${hit.subjectTitle} → ` : ""}
                    {hit.topicTitle} · {hit.type}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : hits && hits.length === 0 ? (
        <p className="text-sm text-muted">
          No {domainLabel(domain)} question mentions that yet — try another phrase.
        </p>
      ) : null}
    </section>
  );
}