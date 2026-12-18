import { useState } from "react";
import { FileText, Highlighter, ListChecks, Upload, X } from "lucide-react";
import { Anchor, Byline } from "../../components/ai/Cite";
import { AskBox } from "../../components/ai/Ask";
import { Trace } from "../../components/ai/Trace";
import { Segmented } from "../../components/controls";
import { DataStates, EmptyState } from "../../components/DataStates";
import { Inline } from "../../components/Inline";
import { Badge, Button, Plate } from "../../components/ui";
import { NoSample, Split, WorkspaceHeader, useWorkspaceContext } from "../../components/workspace/Workspace";
import { DOCS, UPLOADS } from "../../data/pdf";
import { capPath, capabilityById } from "../../data/registry";
import type { DestId, Doc } from "../../data/types";
import { useTask } from "../../lib/ai";
import { usePageTitle } from "../../lib/router";
import { useMotionOK, useStore } from "../../lib/store";
import { cn } from "../../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   PDF INTELLIGENCE — the document, and Gnostiri's reading of it
   The document is the page. Everything Gnostiri says about it lives in a rail
   beside it, and every sentence in the rail carries the page it came from.
   Clicking a passage takes you to the passage. Nothing in the rail can be
   true without a passage behind it, and when there is none Gnostiri says so.
   ──────────────────────────────────────────────────────────────────────────── */

export function PdfWorkspace({ dest }: { dest: DestId }) {
  const { state } = useStore();
  const ws = useWorkspaceContext(dest, "pdf");
  const cap = capabilityById("pdf");
  usePageTitle(cap.name[dest]);
  const uploaded = state.uploaded[dest];
  const base = DOCS[dest];
  const extra = UPLOADS[dest];
  const docs = [base, extra].filter((d) => d.contextId === ws.context.id && (d === base || uploaded));

  return (
    <>
      <WorkspaceHeader
        dest={dest}
        cap="pdf"
        context={ws.context}
        contexts={ws.contexts}
        onContext={ws.setContext}
        sampleId={ws.sample.id}
      />
      {docs.length > 0 ? (
        <Reader key={ws.context.id} dest={dest} docs={docs} />
      ) : (
        <NoSample
          dest={dest}
          cap="pdf"
          context={ws.context}
          sample={ws.sample}
          onSwitch={ws.setContext}
          action={<AddPdf dest={dest} onContext={ws.setContext} label={`Add a PDF to ${ws.context.code ?? ws.context.title}`} />}
        />
      )}
    </>
  );
}

/* ── Add a PDF: the ingest pipeline, watched ─────────────────────────────── */

function AddPdf({ dest, onContext, label }: { dest: DestId; onContext?: (id: string) => void; label?: string }) {
  const { update, log } = useStore();
  const { task, run, cancel } = useTask();
  const doc = UPLOADS[dest];
  const file = `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;

  const start = () =>
    run(
      "Adding a PDF",
      [
        { label: `Uploading ${file}`, detail: `${doc.meta} · sample file` },
        { label: "Reading the text layer" },
        { label: "Finding the sections" },
        { label: "Writing a summary of each section" },
        { label: "Pulling out the key terms" },
      ],
      () => {
        update((s) => ({ ...s, uploaded: { ...s.uploaded, [dest]: true } }));
        onContext?.(doc.contextId);
        log({ dest, cap: "pdf", title: `Added ${doc.title}`, detail: `${doc.meta} · summary and concepts ready`, to: capPath(dest, "pdf") });
      },
    );

  return (
    <div>
      <Button variant="ai" icon={Upload} onClick={start} loading={task.status === "running"}>
        {label ?? "Add a PDF"}
      </Button>
      <p className="mt-2 text-caption text-subtle">
        This prototype has no file picker: it runs the pipeline on a sample file, “{file}”.
      </p>
      {task.status !== "idle" && task.status !== "done" && <Trace task={task} onCancel={cancel} onRetry={start} className="mt-3 text-left" />}
    </div>
  );
}

/* ── The reader ──────────────────────────────────────────────────────────── */

function Reader({ dest, docs }: { dest: DestId; docs: Doc[] }) {
  const { state, update, log } = useStore();
  const motionOK = useMotionOK();
  const [index, setIndex] = useState(0);
  const [pane, setPane] = useState("document");
  const [flash, setFlash] = useState<string | null>(null);
  const [openAsk, setOpenAsk] = useState<number | null>(null);
  const doc = docs[Math.min(index, docs.length - 1)];
  const highlights = state.highlights[doc.id] ?? [];
  const pid = (id: string) => `${doc.id}-${id}`;

  const jump = (paraId: string) => {
    setPane("document");
    setFlash(paraId);
    window.setTimeout(() => {
      const el = document.getElementById(pid(paraId));
      el?.scrollIntoView({ behavior: motionOK ? "smooth" : "auto", block: "center" });
      el?.focus({ preventScroll: true });
    }, 60);
    window.setTimeout(() => setFlash(null), 2600);
  };

  const toggleHighlight = (paraId: string) => {
    const on = highlights.includes(paraId);
    update((s) => {
      const list = s.highlights[doc.id] ?? [];
      return { ...s, highlights: { ...s.highlights, [doc.id]: on ? list.filter((x) => x !== paraId) : [...list, paraId] } };
    });
    if (!on) log({ dest, cap: "pdf", title: "Highlighted a passage", detail: doc.title, to: capPath(dest, "pdf") });
  };

  const citeLabel = (paraId: string) => {
    for (const s of doc.sections) {
      if (s.paras.some((p) => p.id === paraId)) return `p. ${s.page} · ${s.heading}`;
    }
    return paraId;
  };

  const removeUpload = () => {
    update((s) => ({ ...s, uploaded: { ...s.uploaded, [dest]: false } }));
    setIndex(0);
  };

  const documentPane = (
    <div className="space-y-4">
      <Plate className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">
              {doc.author} · {doc.year} · {doc.meta}
            </p>
            <h2 className="mt-2 text-display-md text-ink">{doc.title}</h2>
            <p className="mt-1 text-body-sm text-muted">{doc.origin}</p>
          </div>
          {docs.length > 1 && (
            <Segmented
              items={docs.map((d, i) => ({ value: String(i), label: d.title.split(":")[0] }))}
              value={String(Math.min(index, docs.length - 1))}
              onChange={(v) => {
                setIndex(Number(v));
                setOpenAsk(null);
              }}
              label="Document"
            />
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <Badge tone="neutral" icon={FileText}>
            {doc.sections.length} sections
          </Badge>
          <Badge tone={highlights.length ? "gold" : "neutral"} icon={Highlighter}>
            {highlights.length} highlighted
          </Badge>
          {highlights.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => update((s) => ({ ...s, highlights: { ...s.highlights, [doc.id]: [] } }))}
            >
              Clear highlights
            </Button>
          )}
          {doc === UPLOADS[dest] && (
            <Button size="sm" variant="ghost" icon={X} onClick={removeUpload} className="ml-auto">
              Remove this upload
            </Button>
          )}
        </div>
      </Plate>

      <Plate className="px-5 py-2">
        {doc.sections.map((s) => (
          <section key={s.id} className="border-b border-line py-5 last:border-b-0">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-title text-ink">{s.heading}</h3>
              <span className="shrink-0 font-mono text-caption text-subtle">p. {s.page}</span>
            </div>
            <div className="prose mt-2 max-w-measure">
              {s.paras.map((p) => {
                const on = highlights.includes(p.id);
                return (
                  <p
                    key={p.id}
                    id={pid(p.id)}
                    tabIndex={-1}
                    className={cn(
                      "-mx-2 rounded-xs px-2 py-1 transition-colors focus:outline-none",
                      on && "ai-edge bg-gold/5",
                      flash === p.id && "ring-2 ring-gold",
                    )}
                  >
                    <Inline text={p.text} />
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleHighlight(p.id)}
                      className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-xs px-1.5 text-caption text-subtle transition-colors hover:bg-wash-hover hover:text-ink @laptop:ml-2 @laptop:mt-0 @laptop:min-h-0 @laptop:align-middle"
                    >
                      <Highlighter className="h-3.5 w-3.5" aria-hidden />
                      {on ? "Highlighted" : "Highlight"}
                    </button>
                  </p>
                );
              })}
            </div>
          </section>
        ))}
      </Plate>

      {docs.length === 1 && doc !== UPLOADS[dest] && (
        <Plate variant="quiet" className="p-4">
          <AddPdf dest={dest} />
        </Plate>
      )}
    </div>
  );

  const summaryPane = (
    <div className="ai-surface space-y-3 p-4">
      <Byline>section by section, from the document</Byline>
      <ol className="space-y-3">
        {doc.summary.map((s) => {
          const section = doc.sections.find((x) => x.id === s.sectionId);
          return (
            <li key={s.sectionId} className="rounded-sm border border-line bg-bg px-3.5 py-3">
              <p className="scholar-sm"><Inline text={s.text} /></p>
              {section && (
                <Anchor
                  text={`p. ${section.page} · ${section.heading}`}
                  onClick={() => jump(section.paras[0].id)}
                  className="mt-2"
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );

  const conceptsPane = (
    <div className="ai-surface space-y-3 p-4">
      <Byline>key terms, as the document defines them</Byline>
      <dl className="space-y-3">
        {doc.concepts.map((c) => {
          const section = doc.sections.find((x) => x.id === c.sectionId);
          return (
            <div key={c.id} className="rounded-sm border border-line bg-bg px-3.5 py-3">
              <dt className="text-body-sm font-semibold text-ink"><Inline text={c.term} /></dt>
              <dd className="scholar-sm mt-1"><Inline text={c.def} /></dd>
              {section && (
                <Anchor text={`p. ${section.page} · ${section.heading}`} onClick={() => jump(section.paras[0].id)} className="mt-2" />
              )}
            </div>
          );
        })}
      </dl>
    </div>
  );

  const questionsPane = (
    <div className="ai-surface space-y-3 p-4">
      <Byline>questions this document can answer</Byline>
      {doc.asks.map((a, i) => (
        <div key={i} className="rounded-sm border border-line bg-bg">
          <button
            type="button"
            aria-expanded={openAsk === i}
            onClick={() => setOpenAsk(openAsk === i ? null : i)}
            className="flex min-h-[44px] w-full items-center gap-2 px-3.5 py-2.5 text-left text-body-sm font-medium text-ink transition-colors hover:bg-wash-hover"
          >
            <span className="min-w-0 flex-1"><Inline text={a.q} /></span>
          </button>
          {openAsk === i && (
            <div className="border-t border-line px-3.5 py-3">
              <p className="scholar-sm"><Inline text={a.a} /></p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {a.cites.map((id) => (
                  <Anchor key={id} text={citeLabel(id)} onClick={() => jump(id)} />
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
      <Button size="sm" variant="secondary" to={`${capPath(dest, "questions")}?source=${doc.id}`} icon={ListChecks}>
        Generate questions from this document
      </Button>
    </div>
  );

  const askPane = (
    <AskBox
      label="Ask this document"
      placeholder="What does it say about…"
      scope="this document"
      asks={doc.asks}
      onCite={jump}
      citeLabel={citeLabel}
    />
  );

  return (
    <DataStates
      empty={
        <EmptyState
          icon={FileText}
          title="No document open"
          description="Add a PDF and Gnostiri reads it: a summary of each section, the key terms, and answers that show their pages."
          action={<AddPdf dest={dest} />}
        />
      }
    >
      <Split
        label="Document"
        active={pane}
        onActive={setPane}
        main={{ id: "document", label: "Document", icon: FileText, content: documentPane }}
        aside={[
          { id: "summary", label: "Summary", content: summaryPane },
          { id: "concepts", label: "Concepts", content: conceptsPane },
          { id: "questions", label: "Questions", content: questionsPane },
          { id: "ask", label: "Ask", content: askPane },
        ]}
      />
    </DataStates>
  );
}
