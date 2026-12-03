import Link from "next/link";
import { redirect } from "next/navigation";
import { Coins, Crown, Receipt, RotateCcw, Settings, Trophy } from "lucide-react";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { hasPremiumAccess } from "@/lib/entitlements";
import Avatar from "@/components/ui/Avatar";

export const dynamic = "force-dynamic";

/**
 * Profile — the mobile bottom-tab destination and the drawer's "Profile &
 * settings" entry: who you are, what you hold, and every setting in one list.
 */
export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const premium = await hasPremiumAccess({ id: user.id, email: user.email }, "highschool");
  const [credits, badges, profile] = await Promise.all([
    prisma.leagueCredit.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.leagueBadge.findMany({ where: { userId: user.id }, orderBy: { awardedAt: "desc" } }),
    prisma.profile.findUnique({ where: { userId: user.id }, select: { currentDomain: true } }),
  ]);
  const balance = credits.reduce((sum, row) => sum + row.delta, 0);

  return (
    <main className="mx-auto max-w-2xl px-5 py-8 md:py-12">
      <div className="flex items-center gap-5">
        <Avatar src={user.avatar} name={user.name} email={user.email} size="xl" editable />
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-electric-text">Profile</p>
          <h1 className="mt-3 font-serif text-3xl font-bold text-slate-100 md:text-4xl">
            {user.name ?? user.email ?? "Your account"}
          </h1>
          <p className="mt-2 text-sm text-muted">{user.email ?? ""}</p>
        </div>
      </div>
      {profile?.currentDomain && (
        <p className="mt-2 text-sm text-muted">
          Learning lane: <span className="font-semibold text-ink">{profile.currentDomain === "university" ? "University" : profile.currentDomain === "highschool" ? "High School" : profile.currentDomain}</span>
        </p>
      )}

      <div className="gn-shadow mt-8 rounded-2xl border border-gold/30 bg-gold/[0.06] p-6">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-gold" aria-hidden />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-electric-text">Membership</h2>
        </div>
        <p className="mt-3 font-serif text-2xl font-bold text-slate-100">
          {premium ? "Gnostiri Prime" : "Free plan"}
        </p>
        <p className="mt-2 text-sm text-muted">
          {premium
            ? "Prime is active — paid cups, the full Desk pipeline and premium tutor access are open."
            : "Prime opens the full Desk pipeline, premium cups and the whole library."}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href={premium ? "/billing" : "/pricing"}
            className="gn-motion inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98]"
          >
            {premium ? "Manage membership" : "See Gnostiri Prime"}
          </Link>
          {/* "Manage membership" used to link back to /pricing — the paywall,
              not the account. There is now a page that actually manages it. */}
          {premium && (
            <Link
              href="/billing"
              className="gn-motion inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line px-6 font-semibold text-slate-300 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Receipt className="h-4 w-4" aria-hidden />
              Billing & receipts
            </Link>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="gn-shadow rounded-2xl border border-line bg-surface/40 p-5">
          <div className="flex items-center gap-2">
            <Coins className="h-4 w-4 text-gold" aria-hidden />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-muted">Credits</h2>
          </div>
          <p className="mt-3 font-serif text-3xl font-bold tabular-nums text-slate-100">{balance}</p>
          <p className="mt-1 text-xs text-muted">Redeemable for Prime days — the team handles redemption during the founder period.</p>
        </div>
        <div className="gn-shadow rounded-2xl border border-line bg-surface/40 p-5">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-gold" aria-hidden />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-muted">Badges</h2>
          </div>
          <p className="mt-3 font-serif text-3xl font-bold tabular-nums text-slate-100">{badges.length}</p>
          <p className="mt-1 text-xs text-muted">Earned in the Public Library and the Merit League.</p>
        </div>
      </div>

      {badges.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {badges.map((badge) => (
            <li
              key={badge.id}
              className="gn-badge is-new rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs font-semibold text-slate-100"
            >
              🏆 {badge.label}
            </li>
          ))}
        </ul>
      )}

      <nav aria-label="Profile links" className="mt-8 divide-y divide-line border-y border-line">
        {[
          { href: "/university/revision", label: "Revision Queue", note: "Concepts due for review", Icon: RotateCcw },
          { href: "/library/credits", label: "Credits & badges", note: "Full reward ledger", Icon: Coins },
          { href: "/notifications", label: "Notifications", note: "Feed and delivery preferences", Icon: Trophy },
          { href: "/settings", label: "Settings", note: "Learning goals, sync, appearance", Icon: Settings },
        ].map(({ href, label, note, Icon }) => (
          <Link
            key={href}
            href={href}
            className="gn-motion group flex min-h-[52px] items-center gap-3 py-3.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon className="h-5 w-5 text-slate-400 transition-colors group-hover:text-electric-text" aria-hidden />
            <span>
              <span className="block font-semibold text-slate-100 transition-colors group-hover:text-electric-text">{label}</span>
              <span className="block text-xs text-muted">{note}</span>
            </span>
            <span className="ml-auto text-slate-400 group-hover:text-electric-text" aria-hidden>
              →
            </span>
          </Link>
        ))}
      </nav>
    </main>
  );
}
