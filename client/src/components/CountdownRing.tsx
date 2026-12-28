import { useEffect, useState } from "react";

// SVG countdown ring around the pickup deadline.
// Colour shifts leaf-green → turmeric → chilli as the deadline approaches.
export default function CountdownRing({
  deadline,
  windowStart,
  size = 56,
}: {
  deadline: number;
  windowStart?: number; // e.g. preparedAt — defines the 100% baseline
  size?: number;
}) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  const now = Date.now();
  const remaining = deadline - now;
  const total = Math.max(1, deadline - (windowStart ?? now - 86_400_000));
  const frac = Math.max(0, Math.min(1, remaining / total));

  const stroke =
    remaining <= 0 ? "#4a5f55" : frac > 0.5 ? "#1FA463" : frac > 0.15 ? "#F2A516" : "#D6452B";

  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;

  const h = Math.floor(remaining / 3_600_000);
  const m = Math.floor((remaining % 3_600_000) / 60_000);
  const label = remaining <= 0 ? "!" : h > 0 ? `${h}h` : `${m}m`;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={remaining <= 0 ? "Deadline passed" : `Pickup in ${h}h ${m}m`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5ece7" strokeWidth="5" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          style={{ transition: "stroke-dashoffset 0.4s ease, stroke 0.4s ease" }}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-[11px] font-bold"
        style={{ color: stroke }}
      >
        {label}
      </span>
    </div>
  );
}
