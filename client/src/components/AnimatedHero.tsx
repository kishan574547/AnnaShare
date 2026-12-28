// Animated forest-green header band used at the top of inner pages.
// Floating leaves are decorative only (pointer-events-none, aria-hidden).
import { motion } from "motion/react";
import type { ReactNode } from "react";
import BackButton from "./BackButton";

// A tiny leaf glyph used for the floating particles.
function LeafParticle({ className, style, duration, delay }: {
  className?: string;
  style?: React.CSSProperties;
  duration: number;
  delay: number;
}) {
  return (
    <motion.span
      aria-hidden
      className={`pointer-events-none absolute ${className ?? ""}`}
      style={style}
      animate={{ y: [0, -18, 0], rotate: [0, 24, 0], opacity: [0.15, 0.4, 0.15] }}
      transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C7 7 4 11 4 15a8 8 0 0 0 16 0c0-4-3-8-8-13zm0 18a6 6 0 0 1-6-6c0-2.5 1.8-5.5 6-9 4.2 3.5 6 6.5 6 9a6 6 0 0 1-6 6z" opacity="0.9" />
        <path d="M12 8v10M12 12l-3-2M12 14l3-2" stroke="currentColor" strokeWidth="1.2" fill="none" />
      </svg>
    </motion.span>
  );
}

export default function AnimatedHero({
  title,
  subtitle,
  visual,
  showBack = false, // Layout already renders a global Back button on /app pages
  children,
}: {
  title: string;
  subtitle?: string;
  visual?: ReactNode; // illustration or small 3D canvas for this page
  showBack?: boolean;
  children?: ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="forest-gradient leaf-pattern relative overflow-hidden rounded-[2rem]"
    >
      {/* soft light blobs */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-turmeric/15 blur-3xl" />

      {/* floating leaves */}
      <LeafParticle className="left-[6%] top-[18%] text-emerald-300/60" duration={7} delay={0} />
      <LeafParticle className="left-[22%] top-[70%] text-turmeric/50" duration={9} delay={1.2} />
      <LeafParticle className="right-[30%] top-[12%] text-emerald-200/50" duration={8} delay={0.6} />
      <LeafParticle className="right-[8%] top-[55%] text-cream/30" duration={10} delay={2} />
      <LeafParticle className="left-[45%] top-[8%] text-turmeric/40" duration={8.5} delay={0.3} />

      <div className="relative flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="min-w-0">
          {showBack && <div className="-ml-2 mb-1"><BackButton className="text-emerald-100/80 hover:bg-cream/10 hover:text-cream" /></div>}
          <h1 className="font-display text-2xl font-extrabold text-cream sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1.5 max-w-lg text-sm text-emerald-100/75 sm:text-base">{subtitle}</p>}
          {children}
        </div>
        {visual && <div className="mx-auto w-40 shrink-0 sm:mx-0 sm:w-48">{visual}</div>}
      </div>
    </motion.section>
  );
}
