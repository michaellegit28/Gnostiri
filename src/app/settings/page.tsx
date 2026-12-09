import Link from "next/link";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { THEMES_ALL_FREE } from "@/lib/access";
import { getEntitlements } from "@/lib/entitlements";
import AppearanceControls from "@/components/settings/AppearanceControls";
import ReadingPrefs from "@/components/settings/ReadingPrefs";
import NotificationPrefs from "@/components/settings/NotificationPrefs";
import { LogoMark } from "@/components/brand/Logo";
import LearningPreferences from "@/components/settings/LearningPreferences";
import LearningDomainControls from "@/components/settings/LearningDomainControls";
import TourReplay from "@/components/onboarding/TourReplay";
import {
  DEFAULT_USER_PREFERENCES,
  normalizeUserPreferences,
  type UserPreferenceInput,
} from "@/lib/user-preferences";

export const dynamic = "force-dynamic";

export const metadata = { title: "Settings — Gnostiri" };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  let preferences: UserPreferenceInput = { ...DEFAULT_USER_PREFERENCES };
  let preferencesAvailable = !user;
  let premium = false;

  if (user) {
    try {
      const saved = await prisma.userPreference.findUnique({
        where: { userId: user.id },
        select: {
          country: true,
          examStandard: true,
          dailyGoalMinutes: true,
          srsEnabled: true,
          analyticsOptOut: true,
        },
      });
      preferences = normalizeUserPreferences(saved ?? DEFAULT_USER_PREFERENCES, user.country);
      preferencesAvailable = true;
    } catch {
      preferencesAvailable = false;
    }
    try {
      const entitlements = await getEntitlements({ id: user.id, email: user.email });
      premium = entitlements.plan !== "free";
    } catch {
      premium = false;
    }
    // Launch period: every palette is selectable while payments are unwired.
    if (THEMES_ALL_FREE) premium = true;
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-8 md:py-12">
      <p className="text-[11px] uppercase tracking-[0.3em] text-electric-text">Settings</p>
      <h1 className="mt-3 font-serif text-3xl font-bold text-slate-100 md:text-4xl">Settings</h1>
      <div className="mt-8 space-y-8">
        <LearningPreferences
          initial={preferences}
          authenticated={Boolean(user)}
          available={preferencesAvailable}
        />
        <section aria-labelledby="learning-domain-settings">
          <h2 id="learning-domain-settings" className="font-serif text-xl font-bold text-ink">
            High School / University lane
          </h2>
          <div className="mt-4">
            <LearningDomainControls />
          </div>
        </section>
        <section aria-labelledby="appearance-settings">
          <h2 id="appearance-settings" className="font-serif text-xl font-bold text-ink">
            Appearance & accessibility
          </h2>
          <div className="mt-4">
            <AppearanceControls premium={premium} />
          </div>
          <Link
            href="/brand"
            className="gn-motion mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-surface/50 px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <LogoMark size={20} aria-hidden />
            The Gnostiri mark — see it at 16 to 96px
          </Link>
        </section>
        <section aria-labelledby="reading-settings">
          <h2 id="reading-settings" className="font-serif text-xl font-bold text-ink">
            Reading & display
          </h2>
          <div className="mt-4">
            <ReadingPrefs />
          </div>
        </section>
        <section aria-labelledby="notification-settings">
          <h2 id="notification-settings" className="font-serif text-xl font-bold text-ink">
            Notifications
          </h2>
          <div className="mt-4">
            <NotificationPrefs />
          </div>
        </section>
        <section aria-labelledby="tour-settings">
          <h2 id="tour-settings" className="font-serif text-xl font-bold text-ink">
            Feature tour
          </h2>
          <div className="mt-4">
            <TourReplay />
          </div>
        </section>
      </div>
      <div className="gn-shadow mt-8 rounded-2xl border border-line bg-surface/40 p-5 text-sm text-muted">
        <h2 className="font-semibold text-slate-100">Keyboard shortcuts</h2>
        <ul className="mt-3 space-y-1.5">
          <li><kbd className="rounded border border-line-strong bg-surface-2 px-1.5 py-0.5 text-xs text-slate-300">Ctrl</kbd> / <kbd className="rounded border border-line-strong bg-surface-2 px-1.5 py-0.5 text-xs text-slate-300">⌘</kbd> + <kbd className="rounded border border-line-strong bg-surface-2 px-1.5 py-0.5 text-xs text-slate-300">K</kbd> — jump to any part of the app</li>
          <li><kbd className="rounded border border-line-strong bg-surface-2 px-1.5 py-0.5 text-xs text-slate-300">Esc</kbd> — close menus and overlays</li>
        </ul>
      </div>
      <Link href="/profile" className="gn-motion mt-8 inline-flex min-h-[44px] items-center rounded py-2 text-sm text-slate-400 transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <span aria-hidden="true">← </span>Back to profile
      </Link>
    </main>
  );
}