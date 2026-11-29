"use client";

import { useEffect, useState } from "react";

/**
 * The top three stats as animated progress rings — a fitness-app read of
 * momentum, not rectangular cards. Each ring fills on mount; the number in
 * the middle is always the honest value (the ring caps at its goal).
 */

interface Ring {
  key: string;
  label: string;
  value: number | null;
  display: string;
  goal: number;
  hint: string;
}

const RING_SIZE = 84;
const STROKE = 8;

function Donut({ value, goal, color }: { value: number; goal: number; color: string }) {
  const radius = (RING_SIZE - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const [progress, setProgress] = useState(0);
  const target = Math.max(0, Math.min(1, goal > 0 ? value / goal : 0));

  useEffect(() => {
    const timer = setTimeout(() => setProgress(target), 60);
    return () => clearTimeout(timer);
  }, [target]);

  return (
    <svg width={RING_SIZE} height={RING_SIZE} viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} aria-hidden="true" className="shrink-0">
      <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={radius} fill="none" stroke="rgb(var(--line-strong))" strokeWidth={STROKE} opacity={0.35} />
      <circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - progress)}
        transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
        style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)" }}
      />
    </svg>
  );
}

export default function StatRings({
  streak,
  accuracy,
  minutes,
}: {
  streak: number;
  accuracy: number | null;
  minutes: number | null;
}) {
  const rings: Ring[] = [
    {
      key: "streak",
      label: "Current streak",
      value: streak,
      display: streak > 0 ? `${streak}` : "—",
      goal: 7,
      hint: streak > 0 ? "day streak (7-day ring)" : "finish a session to start one",
    },
    {
      key: "accuracy",
      label: "Assessment accuracy",
      value: accuracy,
      display: accuracy === null ? "—" : `${accuracy}%`,
      goal: 100,
      hint: accuracy === null ? "appears after your first quiz" : "of scored answers",
    },
    {
      key: "minutes",
      label: "Study minutes",
      value: minutes,
      display: minutes === null ? "—" : minutes.toLocaleString("en-US"),
      goal: 120,
      hint: minutes === null ? "appears after your first quiz" : "towards a 2-hour daily goal",
    },
  ];

  return (
    <ul aria-label="Your headline stats" className="grid grid-cols-3 gap-3">
      {rings.map((ring) => (
        <li
          key={ring.key}
          className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface p-4 text-center"
        >
          <div className="relative flex items-center justify-center">
            <Donut
              value={ring.value ?? 0}
              goal={ring.goal}
              color={ring.key === "streak" ? "rgb(var(--warning))" : ring.key === "accuracy" ? "rgb(var(--success))" : "rgb(var(--primary))"}
            />
            <span className="absolute font-serif text-xl font-bold text-ink">
              {ring.display}
              {ring.key === "streak" && ring.value !== null && ring.value > 0 ? <span className="text-xs"> d</span> : null}
            </span>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">{ring.label}</p>
            <p className="mt-0.5 text-xs text-muted">{ring.hint}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}