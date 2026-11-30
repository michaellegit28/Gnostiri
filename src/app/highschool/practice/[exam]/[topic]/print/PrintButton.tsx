"use client";

import { Download } from "lucide-react";

/** Print this set to PDF — the browser's own print dialog is the download. */
export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="gn-motion inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <Download className="h-4 w-4" aria-hidden />
      Download questions (PDF)
    </button>
  );
}