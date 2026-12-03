// Contract tests for the account surfaces: the login form, the password
// recovery flow, signing out, and the checkout return path.
//
// These are source contracts, not browser tests — they assert that the wiring
// exists and cannot silently regress. The one that matters most is the
// sign-out assertion: `signOut` was exported from lib/auth for months with no
// caller anywhere in src, so a student on a shared phone had no way to leave
// their account.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));

test("the login form lets a person see the password they typed", () => {
  const login = q("src/app/login/page.tsx");
  assert.match(login, /<PasswordField/, "the login form uses the shared password field");
  const field = q("src/components/auth/PasswordField.tsx");
  assert.match(field, /aria-pressed=\{shown\}/, "the toggle reports its state, not just an icon");
  assert.match(
    field,
    /aria-label=\{shown \? `Hide \$\{label\.toLowerCase\(\)\}` : `Show \$\{label\.toLowerCase\(\)\}`\}/,
    "and the label changes with it, so a screen reader announces Show/Hide"
  );
  assert.match(field, /type="button"/, "the toggle never submits the form");
});

test("a locked-out student can get back in without creating a new account", () => {
  // The old page had no recovery path at all: a forgotten password meant the
  // email was stranded.
  assert.match(q("src/app/login/page.tsx"), /href="\/login\/forgot"/, "sign-in offers a reset link");
  assert.ok(exists("src/app/login/forgot/page.tsx"), "and the reset-request page exists");
  assert.match(q("src/app/login/forgot/page.tsx"), /requestPasswordReset\(/, "it actually asks for the email");
});

test("the recovery link is exchanged server-side, in OUR route", () => {
  const confirm = q("src/app/auth/confirm/route.ts");
  assert.match(confirm, /verifyOtp\(\{\s*type,\s*token_hash: tokenHash\s*\}/, "the emailed token_hash is exchanged here");
  assert.match(confirm, /dynamic = "force-dynamic"/, "never prerendered — it sets cookies");
  // An open redirect on a recovery link is a full account takeover.
  assert.match(confirm, /startsWith\("\/"\) && !raw\.startsWith\("\/\/"\)/, "the destination is same-site only");
});

test("an expired reset link says so and offers a way out", () => {
  const page = q("src/app/auth/update-password/page.tsx");
  assert.match(page, /confirm link has expired|reset link has expired/, "not a blank page or a raw error");
  assert.match(page, /href="\/login\/forgot"/, "and it links back to requesting a new one");
  assert.match(page, /password !== confirm/, "a typo'd confirmation is caught before the server sees it");
});

test("raw Supabase error text never reaches the student", () => {
  const login = q("src/app/login/page.tsx");
  assert.match(login, /friendlyAuthError\(/, "the login form maps its errors");
  assert.match(q("src/lib/auth.ts"), /friendlyAuthError/);
  assert.match(q("src/lib/auth.ts"), /invalid login credentials/, "the one a typo produces is translated");
});

test("sign-up takes consent, and the pages it points at are real", () => {
  const login = q("src/app/login/page.tsx");
  assert.match(login, /type="checkbox"/, "there is a consent checkbox");
  assert.match(login, /mode === "signup" && !accepted/, "the button is gated on it");
  // A consent link to a 404 is worse than no consent — it is consent nobody gave.
  assert.ok(exists("src/app/terms/page.tsx"), "the terms page exists");
  assert.ok(exists("src/app/privacy/page.tsx"), "and the privacy page exists");
  assert.match(q("src/app/terms/page.tsx"), /not affiliated with/, "the terms are honest about not being the exam board");
});

test("the account is leavable — signOut has a caller", () => {
  // signOut was exported with no caller anywhere in src. On a shared phone
  // that means the next person opens the previous student's account.
  const shell = q("src/components/chrome/AppShell.tsx");
  assert.match(shell, /import \{ signOut \} from "@\/lib\/auth"/, "the shell imports it");
  assert.match(shell, /signOut\(\)/, "and calls it");
  assert.match(shell, /Sign out/, "behind a button that says so");
});

test("checkout returns the student to their own lane", () => {
  const route = q("src/app/api/payments/checkout/route.ts");
  // A High-School buyer used to land on /university?payment=success — the
  // wrong lane, on a page that acknowledged nothing.
  assert.doesNotMatch(route, /success_url:.*\/university/, "the hard-coded university success URL is gone");
  assert.match(route, /\$\{returnTo\}\?payment=success/, "the caller's own lane is used");
  assert.match(q("src/app/pricing/page.tsx"), /next: domainHome\(domain\)/, "and the page sends it");
});

test("the checkout return path cannot be used as an open redirect", () => {
  const route = q("src/app/api/payments/checkout/route.ts");
  assert.match(route, /safeReturnPath\(next\)/, "the return path is validated");
  assert.match(route, /!raw\.startsWith\("\/"\) \|\| raw\.startsWith\("\/\/"\)/, "only same-site relative paths");
});

test("a student who has just paid is told so", () => {
  const page = q("src/app/pricing/page.tsx");
  assert.match(page, /payment === "success"/, "the success state exists");
  assert.match(page, /Payment received/, "and it is a sentence, not a silent redirect");
  assert.match(page, /payment === "cancelled"/, "cancelling is acknowledged too");
  assert.match(page, /No charge was made/, "and does not imply money was taken");
});

test("the pricing page tells the truth about payment availability", () => {
  const page = q("src/app/pricing/page.tsx");
  // The old copy said "Payments are finishing owner-side; this button
  // activates once keys are live" on a button that called a fully wired
  // checkout route with Paystack keys present.
  assert.doesNotMatch(page, /finishing owner-side/, "the 'not built yet' claim is gone");
  assert.match(page, /Paystack/, "the real provider is named");
});

test("one product name, everywhere the student can see it", () => {
  const route = q("src/app/api/payments/checkout/route.ts");
  assert.doesNotMatch(route, /Gnostiri Premium/, "the providers no longer bill it as 'Premium'");
  assert.match(route, /"Gnostiri Prime"/, "they bill it as the product the page sells");
  assert.match(q("src/app/pricing/layout.tsx"), /Gnostiri Prime — Plans/, "and the tab title agrees");
});

test("the legal pages do not promise what the code cannot keep", () => {
  const terms = q("src/app/terms/page.tsx");
  assert.match(terms, /needs-human-review/, "they are honest that questions are not examiner-certified");
  assert.match(terms, /not yet legally reviewed|Owner note/, "and the owner is told review is outstanding");
});
test("the pages that convert a visitor render their form in the server HTML", () => {
  // The bug this pins: useSearchParams() inside a client component that Next.js
  // statically prerenders makes the framework render the SUSPENSE FALLBACK on
  // the server. The route still returns 200, the build still succeeds, every
  // source-reading test still passes — and the page has no form in it.
  // /tutor, /login and /pricing all had it. The login form and the paywall
  // were invisible to anyone without JavaScript, and to everyone on first paint.
  for (const page of [
    "src/app/login/page.tsx",
    "src/app/pricing/page.tsx",
    "src/app/tutor/page.tsx",
  ]) {
    const src = q(page);
    assert.doesNotMatch(src, /useSearchParams\(/, `${page} must not collapse to a loading shell`);
    assert.doesNotMatch(src, /<Suspense/, `${page} must not hide its content behind one`);
  }

  // The hook that replaced it reads the parameter after mount, so the form is
  // in the server HTML and the redirect value still arrives.
  const hook = q("src/lib/query-param.ts");
  assert.match(hook, /useEffect\(/, "the read happens after mount");
  assert.match(hook, /window\.location\.search/, "from the real URL, not the build-time one");
});

test("the login form is what a visitor sees — no loading shell", () => {
  const login = q("src/app/login/page.tsx");
  assert.match(login, /<PasswordField/, "the password field is in the component");
  assert.match(login, /type="email"/, "the email input is in the component");
  assert.match(login, /Continue with Google/, "and the provider button");
  // The component is exported directly — nothing wraps it in a fallback.
  assert.match(login, /export default function LoginPage\(\) \{/, "no Suspense boundary between them");
});
