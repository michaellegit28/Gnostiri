"use client";

import Counter from "@/components/bits/Counter";

/**
 * StatCounter — the count-up number, with its value on the record.
 *
 * React Bits' Counter animates its digits as aria-hidden slots, so left alone
 * a screen reader reads nothing at all — which is exactly the failure our a11y
 * contract forbids. This wrapper keeps the animation and adds the plain value
 * beside it: the animation is the flourish, the number is the fact.
 *
 * The size is inherited, not set: Counter defaults to a 100px font, and a
 * counter at its default inside a `text-4xl` figure row rendered 65px digits
 * and pushed 69px of horizontal scroll onto a 390px phone. `inherit` lets the
 * digits take the parent's type scale, so the number sits in the layout it was
 * placed in instead of redefining it.
 */
export default function StatCounter({
  value,
  className,
  suffix,
}: {
  value: number;
  className?: string;
  /** Rendered after the number, outside the counter — a unit the reader can hear. */
  suffix?: string;
}) {
  return (
    <span className={`inline-flex items-baseline ${className ?? ""}`}>
      <span className="sr-only">{value.toLocaleString()}{suffix ? ` ${suffix}` : ""}</span>
      <span aria-hidden="true">
        <Counter value={value} fontSize="inherit" fontWeight="inherit" duration={0.9} stagger={0.06} textColor="inherit" />
        {suffix ? <span className="ml-1">{suffix}</span> : null}
      </span>
    </span>
  );
}