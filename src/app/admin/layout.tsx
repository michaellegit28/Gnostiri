import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";

/**
 * /admin defense in depth.
 *
 * Every admin page already self-gates. This layout is the net beneath them:
 * a future page that forgets its own gate is still not public. It never
 * renders admin chrome for a caller the allowlist has not admitted.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { authorized } = await requireAdmin();
  if (!authorized) notFound();
  return <>{children}</>;
}