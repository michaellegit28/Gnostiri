import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "./styles/tokens.css";
import "./styles/base.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ToastProvider } from "./components/overlay";
import { AppShell } from "./components/shell/AppShell";
import { ReviewFrame } from "./components/shell/ReviewFrame";
import { OverlayProvider } from "./lib/a11y";
import { RouterProvider } from "./lib/router";
import { StoreProvider } from "./lib/store";
import { Routes } from "./routes";

/* ─────────────────────────────────────────────────────────────────────────────
   GNOSTIRI PROTOTYPE
   A standalone build: fixtures in src/data, no network, no production data.
   State lives in localStorage under "gnostiri.proto.v2".

   The provider order is the app's own: store, router, overlays, toasts; then
   the review frame (a prototype tool), the shell, and the routes.
   ──────────────────────────────────────────────────────────────────────────── */

const root = document.getElementById("root");
if (!root) throw new Error("The #root element is missing from index.html");

createRoot(root).render(
  <StrictMode>
    <StoreProvider>
      <RouterProvider>
        <OverlayProvider>
          <ToastProvider>
            <ReviewFrame>
              <AppShell>
                <ErrorBoundary>
                  <Routes />
                </ErrorBoundary>
              </AppShell>
            </ReviewFrame>
          </ToastProvider>
        </OverlayProvider>
      </RouterProvider>
    </StoreProvider>
  </StrictMode>,
);
