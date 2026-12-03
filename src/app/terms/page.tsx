import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `The terms that govern your use of ${site.name}.`,
};

/**
 * Plain-English terms.
 *
 * These are not legal advice and must be reviewed by the owner before the
 * product charges money — they are written to describe what the product
 * ACTUALLY does today (progress sync, Supabase storage, Paystack payments,
 * question banks marked for human review) rather than to sound impressive.
 * Every claim below is one the code can keep.
 */
export default function TermsPage() {
  return (
    <main className="min-h-screen bg-transparent p-6 text-slate-100">
      <article className="prose-gn mx-auto max-w-3xl space-y-8 py-10">
        <header className="space-y-3">
          <Link href="/" className="gn-motion inline-block rounded text-sm text-slate-400 transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            &#8592; Home
          </Link>
          <h1 className="font-serif text-3xl font-bold text-slate-100">Terms of Service</h1>
          <p className="text-sm text-muted">Last updated 3 December 2026</p>
        </header>

        <Section title="1. What Gnostiri is">
          <p>
            Gnostiri is an exam-preparation study tool. It provides question banks, timed practice,
            study plans, progress tracking and an AI tutor. It is a <strong>study aid, not the exam
            board</strong>, and it is not affiliated with, endorsed by, or connected to WAEC, JAMB,
            NECO, NABTEB, or any other examination body whose name or past papers may appear here for
            study purposes.
          </p>
        </Section>

        <Section title="2. Your account">
          <p>
            You need an account to sync progress across devices. Keep your password to yourself —
            anyone with it can act as you. You are responsible for what happens under your account.
          </p>
        </Section>

        <Section title="3. What we store">
          <ul>
            <li>Your email address and the country you choose (so the app can show the right syllabus).</li>
            <li>Your study progress: attempts, scores, mastery, study plans, certificates.</li>
            <li>A profile picture if you upload one.</li>
          </ul>
          <p>
            This data lives in our Supabase Postgres database. We do not sell it, and we do not use
            your study answers to train third-party models. See the{" "}
            <Link href="/privacy" className="underline hover:text-electric-text">Privacy Policy</Link>{" "}
            for the detail.
          </p>
        </Section>

        <Section title="4. The question banks are not certified">
          <p>
            Questions are drawn from past papers and syllabus material, and <strong>every question in
            our banks is marked <code>needs-human-review</code></strong> — they have not been
            certified correct by an examiner. We keep them accurate but you must always answer from
            your own syllabus and your teacher&rsquo;s guidance, and treat a disagreement with Gnostiri
            as a reason to check, not to change your answer.
          </p>
        </Section>

        <Section title="5. Payments">
          <p>
            Paid plans are handled by our payment providers (Paystack, and Stripe or Razorpay where
            available). We never see or store your card number. Subscriptions renew until you cancel;
            cancel any time from your billing page and you keep access until the period you paid for
            ends.
          </p>
        </Section>

        <Section title="6. The AI tutor">
          <p>
            The tutor is an AI assistant. It can be wrong, and it will sometimes be confidently wrong.
            Use it to explain and to practise, not as the final word on an answer.
          </p>
        </Section>

        <Section title="7. Things you must not do">
          <ul>
            <li>Copy, scrape, or resell the question banks or app content.</li>
            <li>Share an account so several people use one subscription.</li>
            <li>Use the app to cheat in a live examination.</li>
            <li>Attack, overload, or probe the service or its infrastructure.</li>
          </ul>
        </Section>

        <Section title="8. Ending your account">
          <p>
            You can ask us to delete your account and data at any time by contacting us. We may
            suspend an account that breaks these terms. If we withdraw a paid feature you have already
            paid for, we refund the unused part of the period.
          </p>
        </Section>

        <Section title="9. Changes">
          <p>
            If these terms change in a way that matters, we will say so in the app before the change
            takes effect. Continuing to use Gnostiri after that means you accept the new terms.
          </p>
        </Section>

        <section className="rounded-xl border border-line bg-surface p-5 text-sm">
          <h2 className="font-semibold text-slate-100">Owner note — not yet legally reviewed</h2>
          <p className="mt-2 text-muted">
            This page is drafted to describe the product as built. Before launch in a given country it
            needs a lawyer&rsquo;s review and a governing-law clause naming the right jurisdiction,
            and the &ldquo;contact us&rdquo; path needs a real support address wired up.
          </p>
        </section>
      </article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-serif text-xl font-semibold text-slate-100">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-slate-300">{children}</div>
    </section>
  );
}