# Store packaging — Gnostiri

The app is a Next.js PWA (installable from the browser today: manifest, maskable
icons, service worker, Apple touch icon). This document is the honest runbook for
the three stores, and what each one actually requires.

## 0. What already ships

- Web manifest (`src/app/manifest.ts`): standalone display, maskable icon, quick actions.
- Icons in `public/`: `icon-32.png` (tab), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` — all rendered from the logo master by `tools/build-brand-assets.mjs`.
- Service worker (`public/sw.js`) + `ServiceWorker` registration component.
- Apple: `apple-touch-icon.png` + iOS viewport meta.

A student can install it from Chrome/Safari today with no further work.

## 1. Google Play (Trusted Web Activity)

A TWA is a Chrome Custom Tab in full-screen clothing — the app is the site, with
no browser UI. Play requires proof the app and the domain belong together
(Digital Asset Links).

### 1.1 Build the app

```bash
npx @bubblewrap/cli init --manifest https://gnostiri.vercel.app/manifest.json
npx @bubblewrap/cli build
```

Bubblewrap generates the signing key and the download URL; keep the keystore
(owner-side, never in the repo).

### 1.2 Fingerprint → environment

Take the SHA-256 certificate fingerprint from the build output and set it in the
Vercel project (names only live in `.env.example`; the value lives only in the
environment):

| Name | Value |
|---|---|
| `TWA_PACKAGE_NAME` | the application id, e.g. `app.gnostiri.www` (defaults to this) |
| `TWA_SHA256_CERT_FINGERPRINTS` | comma-separated SHA-256 fingerprints (upload key **and** Play App Signing key) |

Both fingerprints are required: Play re-signs with its own key, so upload-key-only
verification fails in production.

### 1.3 Verify

`GET https://gnostiri.vercel.app/.well-known/assetlinks.json` must return the
statement. The route reads the environment: unset → an explanatory 404 (never a
placeholder that silently fails verification); set → the correct JSON with the
package name and fingerprints, cached for an hour.

Then Play's pre-launch report passes and the status bar shows your theme colour.

### 1.4 Listing checklist

- Short description (80 chars) + full description (4000 chars).
- Graphics: 512×512 icon, 1024×500 feature graphic, phone screenshots (16:9 or 9:16).
- Content rating questionnaire (IARC), target audience, privacy policy URL.
- Data safety form: auth (email), learning progress, payments (when wired).

## 2. F-Droid

F-Droid builds **native Android apps from source** — it cannot build a Next.js
app. There is no honest "F-Droid build" of a web app without a wrapper committed
to the repo. The real options:

1. **Wrapper in-repo (recommended if F-Droid matters):** commit a minimal
   Android project (WebView or the Bubblewrap-generated TWA source) so F-Droid
   can build it reproducibly. Nothing to build today — this is a decision, not a
   config change.
2. **Skip F-Droid:** the PWA is already installable from Firefox/Chromium on
   Android, which is what most F-Droid users would do anyway.

Do not claim F-Droid readiness until (1) exists.

## 3. Apple (App Store)

The App Store ships native apps; a PWA cannot be listed. Options:

1. **Add to Home Screen (already works):** the Apple touch icon and standalone
   meta ship today. This is the honest iOS distribution path for now.
2. **TestFlight/App Store:** requires an Xcode shell (WKWebView or a TWA port) —
   owner-side work, same shape as the F-Droid wrapper decision.

## 4. Release discipline

Every store build must come from a green `main` (Vercel build + smoke). The
deployed URL is the app's content authority; store builds never ship private
routes (they are auth-walled server-side, so a store reviewer sees the landing).