"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Topic mastery bar — a horizontal, colour-coded bar that fills from the
 * left when the row scrolls into view. Green at 85%+, orange below 60%.
 */

export default function TopicMasteryBar({ accuracy }: { accuracy: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setFilled(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setFilled(true);
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const pct = Math.round(accuracy * 100);
  const tone = pct >= 85 ? "bg-success" : pct < 60 ? "bg-warning" : "bg-primary";

  return (
    <div ref={ref} className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
      <div
        className={`h-full rounded-full ${tone}`}
        style={{
          width: `${Math.max(2, pct)}%`,
          transform: filled ? "scaleX(1)" : "scaleX(0)",
          transformOrigin: "left",
          transition: "transform 800ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
    </div>
  );
}