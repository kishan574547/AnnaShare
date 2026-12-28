// Rotating showcase of real food photos — crossfade + slow zoom, steam,
// mouse parallax, soft edge blend. No spinning objects; motion stays gentle.
// Respects prefers-reduced-motion (static first image, no autoplay).
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

export interface ShowcasePhoto {
  src: string;
  alt: string;
  label?: string;
}

const INTERVAL_MS = 5500;

export default function PhotoShowcase({
  photos,
  className = "",
  steam = false,
}: {
  photos: ShowcasePhoto[];
  className?: string;
  steam?: boolean;
}) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 });
  const sy = useSpring(my, { stiffness: 60, damping: 20 });
  const px = useTransform(sx, [-1, 1], [-10, 10]);
  const py = useTransform(sy, [-1, 1], [-7, 7]);

  // Auto-advance — paused for reduced motion.
  useEffect(() => {
    if (reduced || photos.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % photos.length), INTERVAL_MS);
    return () => clearInterval(t);
  }, [reduced, photos.length]);

  function onMove(e: React.PointerEvent) {
    if (reduced || e.pointerType !== "mouse") return;
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  }
  function onLeave() {
    mx.set(0);
    my.set(0);
  }

  const current = photos[index];

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`relative overflow-hidden rounded-[1.75rem] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.5)] ring-1 ring-white/10 ${className}`}
      style={{
        maskImage: "radial-gradient(130% 130% at 50% 42%, black 82%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(130% 130% at 50% 42%, black 82%, transparent 100%)",
      }}
    >
      <motion.div style={reduced ? undefined : { x: px, y: py }} className="absolute inset-0">
        {photos.map((p, i) => (
          <motion.img
            key={p.src}
            src={p.src}
            alt={i === index ? p.alt : ""}
            loading={i === 0 ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
            initial={false}
            animate={{
              opacity: i === index ? 1 : 0,
              scale: reduced ? 1 : i === index ? [1, 1.03] : 1.03,
            }}
            transition={
              i === index
                ? { opacity: { duration: 0.9, ease: "easeInOut" }, scale: { duration: 12, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" } }
                : { opacity: { duration: 0.9, ease: "easeInOut" } }
            }
          />
        ))}
      </motion.div>

      {/* Steam over the hot food */}
      {steam && !reduced && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[8%] flex justify-center" aria-hidden>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="mx-3 block h-16 w-7 rounded-full bg-white/50 blur-md"
              animate={{ y: [0, -46], opacity: [0, 0.55, 0], scale: [0.8, 1.15] }}
              transition={{ duration: 4.5, repeat: Infinity, delay: i * 1.4, ease: "easeOut" }}
            />
          ))}
        </div>
      )}

      {/* Progress dots */}
      {photos.length > 1 && !reduced && (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/25 px-3 py-1.5 backdrop-blur-sm">
          {photos.map((p, i) => (
            <button
              key={p.src}
              aria-label={`Show photo ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? "w-5 bg-turmeric" : "w-1.5 bg-white/60 hover:bg-white"
              }`}
            />
          ))}
        </div>
      )}
      <span className="sr-only" aria-live="polite">{current?.label ?? ""}</span>
    </div>
  );
}
