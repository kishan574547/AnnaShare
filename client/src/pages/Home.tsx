import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  UtensilsCrossed,
  HandHeart,
  BadgeCheck,
  ArrowRight,
  Salad,
  Clock3,
  CircleCheck,
  Store,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import PhotoShowcase, { type ShowcasePhoto } from "../components/PhotoShowcase";
import { FOOD_PHOTOS } from "../components/FoodPhoto";

const SHOWCASE: ShowcasePhoto[] = [
  { src: FOOD_PHOTOS.thali, alt: "A traditional Indian meal of rice and curry on a banana leaf", label: "Banana leaf meal" },
  { src: FOOD_PHOTOS.biryani, alt: "A plate of lamb biryani with raita and curry", label: "Biryani" },
  { src: FOOD_PHOTOS.keralaPots, alt: "Rice and chicken curry served in traditional clay pots", label: "Clay pot meal" },
  { src: FOOD_PHOTOS.steelBowl, alt: "Chicken biryani with curry in a steel bowl", label: "Steel bowl meal" },
];

interface Impact {
  servingsCollected: number;
  postsCompleted: number;
  claimsCollected: number;
  avgTimeToClaimMs: number;
}

function fmtAvgClaim(ms: number): string {
  const h = ms / 3_600_000;
  if (h < 1) return `${Math.max(1, Math.round(ms / 60_000))} min`;
  return `${h.toFixed(1)} h`;
}

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.28 },
};

export default function Home() {
  const { status } = useAuth();
  const [impact, setImpact] = useState<Impact | null>(null);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/impact`)
      .then((r) => r.json())
      .then(setImpact)
      .catch(() => {});
  }, []);

  const authed = status === "ready";
  const donorTo = authed ? "/app" : "/signup?role=donor";
  const ngoTo = authed ? "/app" : "/signup?role=ngo";

  return (
    <div>
      {/* ── Hero: dark forest, full screen ─────────────────────────── */}
      <section className="forest-gradient leaf-pattern relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 pb-16 pt-28 sm:pt-32 lg:grid-cols-2 lg:gap-4 lg:pb-24 lg:pt-36">
          <motion.div {...fadeUp}>
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest text-emerald-200">
              <Salad className="h-3.5 w-3.5" /> Zero-waste food rescue
            </p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] text-cream sm:text-6xl">
              Surplus food, shared{" "}
              <span className="text-turmeric">before it spoils.</span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-emerald-100/80">
              Hostels, function halls and restaurants post safe leftover food.
              Verified NGOs nearby claim it and collect it in time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <motion.div whileTap={{ scale: 0.97 }}>
                <Link
                  to={donorTo}
                  className="inline-flex items-center gap-2 rounded-2xl bg-turmeric px-7 py-3.5 font-display text-base font-bold text-leaf-deep shadow-lg shadow-black/20 transition hover:bg-amber-400"
                >
                  Donate food <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
              <motion.div whileTap={{ scale: 0.97 }}>
                <Link
                  to={ngoTo}
                  className="inline-flex items-center gap-2 rounded-2xl border-2 border-cream/25 bg-cream/5 px-7 py-3.5 font-display text-base font-bold text-cream backdrop-blur transition hover:border-cream/50 hover:bg-cream/10"
                >
                  Join as NGO
                </Link>
              </motion.div>
            </div>
            <p className="mt-4 text-xs text-emerald-100/60">
              Free for donors and NGOs. Every claim is verified before pickup.
            </p>
          </motion.div>

          <motion.div
            {...fadeUp}
            transition={{ duration: 0.28, delay: 0.12 }}
            className="relative mx-auto w-full max-w-md lg:max-w-none"
          >
            <PhotoShowcase
              photos={SHOWCASE}
              steam
              className="h-[320px] w-full sm:h-[440px] lg:h-[500px]"
            />
            <p className="mt-3 text-center text-xs text-emerald-100/50">
              Real meals, shared before they spoil — one post at a time.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── Impact numbers — real data only ────────────────────────── */}
      {impact && (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <div className="grid grid-cols-3 gap-3 sm:gap-5">
            {[
              { icon: Salad, value: impact.servingsCollected.toLocaleString(), label: "servings collected" },
              { icon: CircleCheck, value: impact.postsCompleted.toLocaleString(), label: "posts completed" },
              {
                icon: Clock3,
                value: impact.avgTimeToClaimMs ? fmtAvgClaim(impact.avgTimeToClaimMs) : "—",
                label: "avg time to claim",
              },
            ].map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.25, delay: i * 0.07 }}
                whileHover={{ y: -4 }}
                className="rounded-3xl border border-leaf/10 bg-white p-4 text-center shadow-sm sm:p-6"
              >
                <s.icon className="mx-auto h-5 w-5 text-fresh" />
                <div className="mt-2 font-display text-2xl font-extrabold text-leaf sm:text-3xl">
                  {s.value}
                </div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-ink-soft sm:text-xs">
                  {s.label}
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* ── Three-step journey ─────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.25 }}
          className="font-display text-2xl font-bold sm:text-3xl"
        >
          Three steps to a shared meal
        </motion.h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              icon: UtensilsCrossed,
              title: "A donor posts food",
              body: "Title, servings, deadline, pickup pin and a safety declaration.",
            },
            {
              icon: HandHeart,
              title: "An NGO claims it",
              body: "Verified NGOs see nearby posts on a map and claim the one they can reach.",
            },
            {
              icon: BadgeCheck,
              title: "Pickup with a code",
              body: "The NGO shows a pickup code; the donor confirms. Food feeds people, not landfills.",
            },
          ].map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.25, delay: i * 0.08 }}
              whileHover={{ y: -5 }}
              className="rounded-3xl border border-leaf/10 bg-white p-6 shadow-sm"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-turmeric/15 text-turmeric">
                <s.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold">
                <span className="mr-1 text-fresh">{i + 1}.</span> {s.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{s.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Donor & NGO sections ───────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pb-4 pt-16">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.28 }}
            className="relative overflow-hidden rounded-3xl bg-leaf p-7 text-cream sm:p-9"
          >
            <div className="leaf-pattern absolute inset-0" />
            <div className="relative">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-turmeric text-leaf-deep">
                <Store className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-2xl font-extrabold">For donors</h3>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-emerald-100/85">
                Hostels, halls and restaurants post surplus food in under two minutes.
                Set a deadline, drop a pin, confirm pickup with a code.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-emerald-100/80">
                <li className="flex items-center gap-2"><CircleCheck className="h-4 w-4 text-turmeric" /> Free, always</li>
                <li className="flex items-center gap-2"><CircleCheck className="h-4 w-4 text-turmeric" /> Exact address shared only with the claiming NGO</li>
                <li className="flex items-center gap-2"><CircleCheck className="h-4 w-4 text-turmeric" /> Live status updates</li>
              </ul>
              <Link
                to={donorTo}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-turmeric px-5 py-2.5 font-display font-bold text-leaf-deep transition hover:bg-amber-400"
              >
                Start donating <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.28, delay: 0.08 }}
            className="relative overflow-hidden rounded-3xl border border-leaf/15 bg-white p-7 shadow-sm sm:p-9"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-fresh/10 text-fresh">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-display text-2xl font-extrabold">For NGOs</h3>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">
              Verified NGOs see available food on a map sorted by distance and deadline.
              Claim it, collect it, confirm with the pickup code.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-ink-soft">
              <li className="flex items-center gap-2"><CircleCheck className="h-4 w-4 text-fresh" /> One claim per post — no races</li>
              <li className="flex items-center gap-2"><CircleCheck className="h-4 w-4 text-fresh" /> Approximate pins until you claim</li>
              <li className="flex items-center gap-2"><CircleCheck className="h-4 w-4 text-fresh" /> Admin-verified organisations only</li>
            </ul>
            <Link
              to={ngoTo}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-leaf px-5 py-2.5 font-display font-bold text-cream transition hover:bg-leaf-dark"
            >
              Join as NGO <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </section>

      <div className="h-10" />
    </div>
  );
}
