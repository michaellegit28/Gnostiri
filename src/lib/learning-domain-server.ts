import { cookies } from "next/headers";
import prisma from "@/lib/db";
import {
  DEFAULT_LEARNING_DOMAIN,
  LEARNING_DOMAIN_STORAGE_KEY,
  normalizeLearningDomain,
  type LearningDomain,
} from "./learning-domain";

/**
 * Server-side read of the lane cookie set by the domain switcher. This is an
 * IA preference, never an entitlement: subscription checks stay where they are.
 */
export function learningDomainFromCookies() {
  const jar = cookies();
  return normalizeLearningDomain(jar.get(LEARNING_DOMAIN_STORAGE_KEY)?.value);
}

/**
 * The active learning lane, resolved the same way everywhere server-side:
 * the signed-in profile first, then the device cookie, then the default.
 * Server-only (it reads the DB) — never import from a client component.
 */
export async function resolveLearningDomain(userId?: string | null): Promise<LearningDomain> {
  if (userId) {
    const profile = await prisma.profile.findUnique({
      where: { userId },
      select: { currentDomain: true },
    });
    const fromProfile = normalizeLearningDomain(profile?.currentDomain);
    if (fromProfile) return fromProfile;
  }
  return learningDomainFromCookies() ?? DEFAULT_LEARNING_DOMAIN;
}