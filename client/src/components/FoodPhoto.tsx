// Natural photographic food visual with gentle motion:
//  - ~3% slow zoom over 12s
//  - soft steam rising over the food (opt-in via `steam`)
//  - subtle mouse parallax on desktop
//  - soft edge blend into the forest background + realistic shadow
// All motion disabled under prefers-reduced-motion.
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useRef } from "react";

export const FOOD_PHOTOS = {
  thali: "/photos/pexels-11638817.webp",       // rice + curry on banana leaf
  biryani: "/photos/pexels-35267287.webp",    // lamb biryani plate
  keralaPots: "/photos/pexels-34159112.webp", // clay pots, Kerala meal
  steelBowl: "/photos/pexels-9609860.webp",   // chicken biryani, steel bowl
  packing: "/photos/pexels-6590928.webp",     // volunteers packing food boxes
  handover: "/photos/pexels-6646952.webp",    // volunteers with donation goods
} as const;

export default function FoodPhoto({
  src,
  alt,
  className = "",
  steam = false,
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  steam?: boolean;
  eager?: boolean;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 });
  const sy = useSpring(my, { stiffness: 60, damping: 20 });
  const px = useTransform(sx, [-1, 1], [-10, 10]);
  const py = useTransform(sy, [-1, 1], [-7, 7]);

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

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`relative overflow-hidden rounded-[1.75rem] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.5)] ring-1 ring-white/10 ${className}`}
      style={{
        // soft edge: fades gently into whatever is behind it
        maskImage: "radial-gradient(130% 130% at 50% 42%, black 82%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(130% 130% at 50% 42%, black 82%, transparent 100%)",
      }}
    >
      <motion.div style={reduced ? undefined : { x: px, y: py }} className="h-full w-full">
        <motion.img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover"
          animate={reduced ? undefined : { scale: [1, 1.03] }}
          transition={{ duration: 12, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
        />
      </motion.div>

      {/* Steam — only over the hot food, bottom-centre */}
      {steam && !reduced && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[8%] flex justify-center gap-6" aria-hidden>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="block h-16 w-7 rounded-full bg-white/50 blur-md"
              style={{ marginLeft: i === 1 ? 26 : 0, marginRight: i === 1 ? 26 : 0 }}
              animate={{ y: [0, -46], opacity: [0, 0.55, 0], scale: [0.8, 1.15] }}
              transition={{ duration: 4.5, repeat: Infinity, delay: i * 1.4, ease: "easeOut" }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
