// Flat SVG illustrations per page — no external assets, palette-matched.
import type { ReactNode } from "react";

function Svg({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 200 160" className={className} role="img" aria-hidden="true">
      {children}
    </svg>
  );
}

// Donor: a food box with a leaf.
export function BoxArt({ className = "" }: { className?: string }) {
  return (
    <Svg className={className}>
      <rect x="45" y="70" width="110" height="70" rx="10" fill="#b4552d" />
      <rect x="45" y="52" width="110" height="26" rx="8" fill="#8f3f1f" />
      <path d="M100 52 V140 M45 86 H155" stroke="#7c3319" strokeWidth="4" />
      <path d="M100 52c-14-14-30-16-30-16s4-14 18-12c10 1 12 16 12 28z" fill="#16a36a" />
      <path d="M100 52c14-14 30-16 30-16s-4-14-18-12c-10 1-12 16-12 28z" fill="#0b3d2e" />
      <circle cx="70" cy="105" r="7" fill="#ff9f1c" />
      <circle cx="130" cy="112" r="7" fill="#ef5d4a" />
      <circle cx="100" cy="120" r="7" fill="#16a36a" />
    </Svg>
  );
}

// NGO: helping hands / heart.
export function HandsArt({ className = "" }: { className?: string }) {
  return (
    <Svg className={className}>
      <path
        d="M30 110c0-22 14-38 32-38 8 0 14 3 18 8 4-5 10-8 18-8 18 0 32 16 32 38v18a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8z"
        fill="#16a36a"
      />
      <path
        d="M100 62c-12-10-30-8-38 4-6 9-2 20 8 24l6 2-4 6c-3 5 1 11 7 10l4-1 2 7c1 5 8 6 11 2l3-4 3 4c3 4 10 3 11-2l2-7 4 1c6 1 10-5 7-10l-4-6 6-2c10-4 14-15 8-24-8-12-26-14-38-4z"
        fill="#ef5d4a"
      />
      <path d="M88 74l8 8 16-16" stroke="#fcfbf7" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// Shield for NGO verification.
export function ShieldArt({ className = "" }: { className?: string }) {
  return (
    <Svg className={className}>
      <path d="M100 22l52 18v34c0 34-22 54-52 66-30-12-52-32-52-66V40z" fill="#0b3d2e" />
      <path d="M100 34l40 14v26c0 26-17 42-40 52-23-10-40-26-40-52V48z" fill="#16a36a" opacity="0.25" />
      <path d="M78 86l15 15 30-32" stroke="#ff9f1c" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="100" cy="30" r="6" fill="#ff9f1c" />
    </Svg>
  );
}

// Map with pins for the NGO available-food page.
export function MapArt({ className = "" }: { className?: string }) {
  return (
    <Svg className={className}>
      <rect x="20" y="20" width="160" height="120" rx="16" fill="#e8f2ea" />
      <path d="M20 70 H180 M70 20 V140 M130 20 V140" stroke="#cfe0d2" strokeWidth="6" />
      <path d="M20 100 Q60 80 100 100 T180 95" stroke="#bcd8c4" strokeWidth="8" fill="none" />
      <g transform="translate(60 55)">
        <path d="M0 0c-9-12-26-12-26 0 0 14 26 30 26 30s26-16 26-30c0-12-17-12-26 0z" fill="#ef5d4a" />
        <circle cx="0" cy="-6" r="7" fill="#fcfbf7" />
      </g>
      <g transform="translate(135 95) scale(0.8)">
        <path d="M0 0c-9-12-26-12-26 0 0 14 26 30 26 30s26-16 26-30c0-12-17-12-26 0z" fill="#16a36a" />
        <circle cx="0" cy="-6" r="7" fill="#fcfbf7" />
      </g>
      <g transform="translate(105 40) scale(0.65)">
        <path d="M0 0c-9-12-26-12-26 0 0 14 26 30 26 30s26-16 26-30c0-12-17-12-26 0z" fill="#ff9f1c" />
        <circle cx="0" cy="-6" r="7" fill="#fcfbf7" />
      </g>
    </Svg>
  );
}

// Chart for admin impact.
export function ChartArt({ className = "" }: { className?: string }) {
  return (
    <Svg className={className}>
      <rect x="30" y="110" width="140" height="10" rx="5" fill="#d8e6da" />
      <rect x="45" y="80" width="20" height="30" rx="5" fill="#16a36a" />
      <rect x="75" y="60" width="20" height="50" rx="5" fill="#0b3d2e" />
      <rect x="105" y="70" width="20" height="40" rx="5" fill="#ff9f1c" />
      <rect x="135" y="45" width="20" height="65" rx="5" fill="#16a36a" />
      <path d="M40 60 Q90 30 160 50" stroke="#ef5d4a" strokeWidth="4" fill="none" strokeDasharray="6 6" />
      <circle cx="160" cy="50" r="6" fill="#ef5d4a" />
    </Svg>
  );
}

// Pickup ticket / code for post details & claims.
export function TicketArt({ className = "" }: { className?: string }) {
  return (
    <Svg className={className}>
      <path d="M30 55h140v14a12 12 0 0 0 0 24v14H30v-14a12 12 0 0 0 0-24z" fill="#0b3d2e" />
      <path d="M30 55h140v8H30zM30 105h140v8H30z" fill="#fcfbf7" opacity="0.15" />
      <circle cx="148" cy="87" r="10" fill="#ff9f1c" />
      <text x="148" y="91" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#0b3d2e">4</text>
      <rect x="48" y="72" width="60" height="8" rx="4" fill="#16a36a" opacity="0.7" />
      <rect x="48" y="92" width="40" height="8" rx="4" fill="#16a36a" opacity="0.4" />
    </Svg>
  );
}

// Plate for history / empty states.
export function PlateArt({ className = "" }: { className?: string }) {
  return (
    <Svg className={className}>
      <ellipse cx="100" cy="95" rx="75" ry="30" fill="#0b3d2e" />
      <ellipse cx="100" cy="88" rx="75" ry="30" fill="#fcfbf7" />
      <ellipse cx="100" cy="84" rx="52" ry="20" fill="#f3ead6" />
      <circle cx="82" cy="80" r="6" fill="#ef5d4a" />
      <circle cx="105" cy="76" r="6" fill="#16a36a" />
      <circle cx="122" cy="84" r="6" fill="#ff9f1c" />
      <path d="M55 60c-8-10-20-12-20-12s3-9 14-8c7 1 8 12 8 20zM145 60c8-10 20-12 20-12s-3-9-14-8c-7 1-8 12-8 20z" fill="#16a36a" />
    </Svg>
  );
}
