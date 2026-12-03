import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `What ${site.name} collects, why, and how to have it deleted.`,
};

/**
 * Privacy policy written to match the actual data flows in this codebase —
 * Supabase Auth for identity, Supabase Postgres for study data, Supabase
 * Storage for profile pictures, Paystack/Stripe/Razorpay for payments. No
 * claim here about data we do not in fact hold. Owner + legal review still
 * required before launch.
 */
export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-transparent p-6 text-slate-100">
      <article className="mx-auto max-w-3xl space-y-8 py-10">
        <header className="space-y-3">
          <Link href="/" className="gn-motion inline-block rounded text-sm text-slate-400 transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            &#8592; Home
          </Link>
          <h1 className="font-serif text-3xl font-bold text-slate-100">Privacy Policy</h1>
          <p className="text-sm text-muted">Last updated 3 December 2026</p>
        </header>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-slate-100">The short version</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            We collect the minimum needed to make your progress follow you between devices: an email
            address, your country, and your study activity. We do not sell your data, we do not run
            advertising networks, and we do not use your answers to train outside models.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-slate-100">What we collect and why</h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-slate-200">
                  <th scope="col" className="py-2 pr-4 font-semibold">Data</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Why</th>
                  <th scope="col" className="py-2 font-semibold">Where</th>
                </tr>
              </thead>
              <tbody className="text-slate-300">
                {[
                  ["Email address", "To sign you in and secure your account", "Supabase Auth"],
                  ["Password", "To verify it's you — stored only as a one-way hash, never readable", "Supabase Auth"],
                  ["Country", "To show the right syllabus and pricing", "Your profile"],
                  ["Study progress", "Scores, attempts, mastery, plans, certificates", "Supabase Postgres"],
                  ["Profile picture", "If you choose to upload one", "Supabase Storage"],
                  ["Payment records", "To prove a subscription and restore access", "Payment provider"],
                  ["Technical logs", "Errors and abuse prevention", "Hosting logs"],
                ].map(([what, why, where]) => (
                  <tr key={what} className="border-b border-line/60 align-top">
                    <td className="py-2 pr-4 font-medium text-slate-200">{what}</td>
                    <td className="py-2 pr-4">{why}</td>
                    <td className="py-2">{where}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-slate-100">Cookies and sign-in</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            We use cookies to keep you signed in and to protect the sign-in form from abuse. We do not
            use advertising or cross-site tracking cookies. You can sign out at any time, which clears
            the session cookie on this device.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-slate-100">Who else sees your data</h2>
          <ul className="space-y-2 text-sm leading-relaxed text-slate-300">
            <li>
              <strong className="text-slate-200">Supabase</strong> — hosts our database, auth and file
              storage, under their own privacy terms.
            </li>
            <li>
              <strong className="text-slate-200">Payment providers</strong> — Paystack, Stripe or
              Razorpay process card details themselves. We never receive your card number.
            </li>
            <li>
              <strong className="text-slate-200">The AI tutor provider</strong> — when you ask the tutor
              a question, that question and the lesson context are sent to our AI provider to produce
              an answer. Don&rsquo;t paste personal information into the tutor.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-slate-100">Your rights</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            You can ask us to show you your data, correct it, export it, or delete it — including
            deleting your whole account. Contact us through the support page and we will action it.
            Where your country&rsquo;s law gives you stronger rights (Nigeria&rsquo;s NDPR, Ghana&rsquo;s
            Data Protection Act, Kenya&rsquo;s DPA, the EU/UK GDPR, India&rsquo;s DPDP Act), those rights
            apply.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-slate-100">Children</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Gnostiri is built for high-school and university students. We do not knowingly collect data
            from children under 13. If you are a parent or guardian and believe a child has an account,
            contact us and we will remove it.
          </p>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5 text-sm">
          <h2 className="font-semibold text-slate-100">Owner note — not yet legally reviewed</h2>
          <p className="mt-2 text-muted">
            This describes the data flows as actually built. Before launch it needs a named data
            controller, a real contact address, a retention period for logs, and legal review against
            the NDPR / GDPR / DPDP obligations in the markets we sell into.
          </p>
        </section>
      </article>
    </main>
  );
}