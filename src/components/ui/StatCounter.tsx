"use client";

import Counter from "@/components/bits/Counter";

/**
 * StatCounter — the count-up number, with its value on the record.
 *
 * React Bits' Counter animates its digits as aria-hidden slots, so left alone
 * a screen reader reads nothing at all — which is exactly the failure our a11y
 * contract forbids. This wrapper keeps the animation and adds the plain value
 * beside it: the animation is the flourish, the number is the fact.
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
    <span className={className}>
      <span className="sr-only">{value.toLocaleString()}{suffix ? ` ${suffix}` : ""}</span>
      <span aria-hidden="true">
        <Counter value={value} />
        {suffix ? <span className="ml-1">{suffix}</span> : null}
      </span>
    </span>
  );
}