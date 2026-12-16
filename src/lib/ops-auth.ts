import { hasOpsSecret } from "./ops-secret";
import { requireAdmin } from "./admin-auth";

/**
 * Authorized ops access.
 *
 * This is the OR composition used by the privileged tools: an authenticated
 * ADMIN_EMAILS session OR the ops bearer secret. The high-value launch-token
 * and season-close routes previously accepted only the shared secret, so a
 * leaked URL granted access to token minting and season payouts.
 */
export { hasOpsSecret };

export async function hasAdminOrOpsSecret(req: Parameters<typeof hasOpsSecret>[0]): Promise<boolean> {
  if (hasOpsSecret(req)) return true;
  const gate = await requireAdmin();
  return gate.authorized && gate.user != null;
}