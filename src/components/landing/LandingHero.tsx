"use client";

import Link from "next/link";
import Magnet from "@/components/bits/Magnet";
import { useMotionOK } from "@/lib/motion";

/**
 * LandingCta — the landing hero's primary call to action, with a magnetic pull
 * on precise pointers only.
 *
 * The magnet is a desktop affordance: on a touch screen there is no hover to
 * pull against, and a drag on the CTA would fight the tap. So it is disabled
 * unless the device actually has a fine pointer — the same reason the pull is
 * disabled under Lite Mode and prefers-reduced-motion.
 */
export default function LandingCta({ children }: { children: React.ReactNode }) {
  const motionOK = useMotionOK();
  const finePointer =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: fine)").matches;

  if (!motionOK || !finePointer) {
    return (
      <Link
        href="/login"
        className="inline-flex min-h-[52px] items-center rounded-xl bg-primary px-8 text-base font-semibold text-on-primary shadow-[var(--shadow-lift)] transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {children}
      </Link>
    );
  }

  return (
    <Magnet magnetStrength={2.5} maxOffset={10} padding={80} tilt={4} className="inline-flex">
      <Link
        href="/login"
        className="gn-motion inline-flex min-h-[52px] items-center rounded-xl bg-primary px-8 text-base font-semibold text-on-primary shadow-[var(--shadow-lift)] transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {children}
      </Link>
    </Magnet>
  );
}