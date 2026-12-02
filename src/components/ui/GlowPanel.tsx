"use client";

import BorderGlow from "@/components/bits/BorderGlow";
import { useMotionOK } from "@/lib/motion";

/**
 * GlowPanel — a bordered panel whose edge catches the pointer, in our tokens.
 *
 * BorderGlow ships its own colour props; we hand it the app's accent through
 * CSS custom properties so it follows whichever theme is live (electric blue in
 * Midnight Scholar, gold in Scholar Gold) without the component knowing our
 * palette exists. Animation is dropped when motion is off — Lite Mode and
 * prefers-reduced-motion both disable it here.
 */
export default function GlowPanel({
  children,
  className = "",
  radius = 16,
}: {
  children: React.ReactNode;
  className?: string;
  radius?: number;
}) {
  const motionOK = useMotionOK();
  return (
    <BorderGlow
      animated={motionOK}
      glowColor="rgb(var(--primary))"
      backgroundColor="rgb(var(--surface))"
      borderRadius={radius}
      glowIntensity={0.5}
      glowRadius={90}
      edgeSensitivity={22}
      className={className}
    >
      {children}
    </BorderGlow>
  );
}