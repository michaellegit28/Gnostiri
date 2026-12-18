import { capPath } from "./registry";
import { DOCS, UPLOADS } from "./pdf";
import { TRANSCRIPTS } from "./lecture";
import { NOTES } from "./notes";
import type { DestId, Doc, NoteDoc, Source, Transcript } from "./types";

/* ─────────────────────────────────────────────────────────────────────────────
   CORPUS
   Everything the AI can read for a division: documents, recordings and notes.
   Several workspaces draw from the same corpus, so a document opened in PDF
   Intelligence is the same document the Question Generator works from.
   ──────────────────────────────────────────────────────────────────────────── */

export function sourcesFor(dest: DestId, includeUploads = false): Source[] {
  const docs: Doc[] = [DOCS[dest], ...(includeUploads ? [UPLOADS[dest]] : [])];
  return [...docs, TRANSCRIPTS[dest], NOTES[dest]];
}

export function findSource(dest: DestId, id: string, includeUploads = false): Source | undefined {
  return sourcesFor(dest, includeUploads).find((s) => s.id === id);
}

/** The workspace a source opens in. */
export function sourcePath(source: Source): string {
  const cap = source.kind === "document" ? "pdf" : source.kind === "lecture" ? "lecture" : "notes";
  return capPath(source.dest, cap);
}

export const sourceIconName = (kind: Source["kind"]) => kind;

export const transcriptOf = (source: Source): Transcript | undefined =>
  source.kind === "lecture" ? TRANSCRIPTS[source.dest] : undefined;

export const noteOf = (source: Source): NoteDoc | undefined => (source.kind === "note" ? NOTES[source.dest] : undefined);

export const docOf = (source: Source): Doc | undefined => {
  if (source.kind !== "document") return undefined;
  return source.id === UPLOADS[source.dest].id ? UPLOADS[source.dest] : DOCS[source.dest];
};
