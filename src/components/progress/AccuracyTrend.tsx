"use client";

/**
 * Assessment accuracy over the last 10 sessions — a line that draws itself
 * in on mount. Fewer than two sessions shows the faint placeholder line and
 * an honest prompt instead of an empty rectangle.
 */

interface Point {
  date: string;
  accuracy: number;
}

const WIDTH = 320;
const HEIGHT = 96;

export default function AccuracyTrend({ points }: { points: Point[] }) {
  const ready = points.length >= 2;
  const coords = points.map((point, index) => ({
    x: points.length === 1 ? WIDTH / 2 : (index / (points.length - 1)) * (WIDTH - 16) + 8,
    y: HEIGHT - 8 - (point.accuracy / 100) * (HEIGHT - 24),
    accuracy: point.accuracy,
  }));
  const path = coords.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const area = coords.length > 1 ? `${path} L${coords[coords.length - 1].x.toFixed(1)},${HEIGHT - 8} L${coords[0].x.toFixed(1)},${HEIGHT - 8} Z` : "";

  return (
    <section aria-labelledby="accuracy-heading" className="rounded-2xl border border-line bg-surface p-5">
      <h2 id="accuracy-heading" className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">
        Accuracy trend
      </h2>
      <p className="mt-1 text-xs text-muted">Your last {points.length} scored session{points.length === 1 ? "" : "s"}</p>

      {ready ? (
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="mt-3 h-28 w-full"
          role="img"
          aria-label={`Accuracy over your last ${points.length} sessions: ${points.map((point) => `${point.accuracy}%`).join(", ")}`}
        >
          <defs>
            <linearGradient id="accuracy-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity="0.28" />
              <stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill="url(#accuracy-fill)" style={{ animation: "gn-fade-in 900ms ease both" }} />
          <path
            d={path}
            fill="none"
            stroke="rgb(var(--primary))"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              strokeDasharray: 1000,
              animation: "gn-line-draw 1100ms cubic-bezier(0.22, 1, 0.36, 1) both",
            }}
          />
          {coords.map((point, index) => (
            <circle key={index} cx={point.x} cy={point.y} r={3} fill="rgb(var(--primary))" style={{ animation: `gn-fade-in 400ms ease ${600 + index * 60}ms both` }} />
          ))}
        </svg>
      ) : (
        <div className="mt-3">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-28 w-full" aria-hidden="true">
            <path
              d={`M8,${HEIGHT - 30} L60,${HEIGHT - 45} L120,${HEIGHT - 38} L180,${HEIGHT - 60} L240,${HEIGHT - 52} L${WIDTH - 8},${HEIGHT - 70}`}
              fill="none"
              stroke="rgb(var(--line-strong))"
              strokeWidth={2}
              strokeDasharray="5 6"
              opacity={0.6}
            />
          </svg>
          <p className="text-sm text-muted">Your accuracy trend will appear here after your first quiz.</p>
        </div>
      )}
    </section>
  );
}