import { NextResponse } from "next/server";

// Digital Asset Links — the file an Android Trusted Web Activity (Play Store
// build) checks to prove the app and the site belong together.
//
// Fingerprints are DEPLOYMENT CONFIG, not code: they come from the
// environment (TWA_PACKAGE_NAME + TWA_SHA256_CERT_FINGERPRINTS, comma
// separated). An unconfigured deployment 404s with an explanation instead of
// shipping a placeholder that would silently fail verification.
//
// See docs/store-packaging.md for the full runbook.

const DEFAULT_PACKAGE = "app.gnostiri.www";

export const dynamic = "force-dynamic";

export async function GET() {
  const packageName = process.env.TWA_PACKAGE_NAME?.trim() || DEFAULT_PACKAGE;
  const fingerprints = (process.env.TWA_SHA256_CERT_FINGERPRINTS ?? "")
    .split(",")
    .map((value) => value.trim().toUpperCase().replace(/\s+/g, ":"))
    .filter(Boolean);

  if (fingerprints.length === 0) {
    return new NextResponse(
      "Digital Asset Links are not configured on this deployment. Set TWA_PACKAGE_NAME and TWA_SHA256_CERT_FINGERPRINTS (see docs/store-packaging.md).",
      { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } }
    );
  }

  return NextResponse.json(
    [
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: packageName,
          sha256_cert_fingerprints: fingerprints,
        },
      },
    ],
    { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } }
  );
}