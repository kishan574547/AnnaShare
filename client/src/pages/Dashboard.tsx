import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  PlusCircle,
  PackageOpen,
  HandHeart,
  Salad,
  ArrowRight,
  UtensilsCrossed,
  WifiOff,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { api, friendlyError } from "../lib/api";
import Layout from "../components/Layout";
import PostCard from "../components/PostCard";
import type { PostDto } from "../types-shared";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const { profile } = useAuth();
  const [posts, setPosts] = useState<PostDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const data = await api<{ posts: PostDto[] }>("/api/posts");
      setPosts(data.posts);
    } catch (e) {
      setError(friendlyError(e));
    }
  }
  useEffect(() => {
    if (profile?.role === "donor") void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.role]);

  if (!profile) return null;

  if (profile.role === "ngo") {
    return (
      <Layout>
        <h1 className="font-display text-2xl font-bold">NGO dashboard</h1>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link to="/app/available" className="rounded-2xl border border-leaf/10 bg-white p-5 transition hover:border-fresh">
            <div className="font-display font-bold">Available food</div>
            <p className="mt-1 text-sm text-ink-soft">Browse and claim surplus food near you.</p>
          </Link>
          <Link to="/app/ngo/verify" className="rounded-2xl border border-leaf/10 bg-white p-5 transition hover:border-fresh">
            <div className="font-display font-bold">Verification status</div>
            <p className="mt-1 text-sm text-ink-soft">Submit or check your NGO verification.</p>
          </Link>
          <Link to="/app/claims" className="rounded-2xl border border-leaf/10 bg-white p-5 transition hover:border-fresh">
            <div className="font-display font-bold">My claims</div>
            <p className="mt-1 text-sm text-ink-soft">Active and past claims with pickup codes.</p>
          </Link>
        </div>
      </Layout>
    );
  }

  if (profile.role === "admin") {
    return (
      <Layout>
        <h1 className="font-display text-2xl font-bold">Admin dashboard</h1>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link to="/app/admin/ngos" className="rounded-2xl border border-leaf/10 bg-white p-5 transition hover:border-fresh">
            <div className="font-display font-bold">NGO approvals</div>
          </Link>
          <Link to="/app/admin/posts" className="rounded-2xl border border-leaf/10 bg-white p-5 transition hover:border-fresh">
            <div className="font-display font-bold">All posts</div>
          </Link>
          <Link to="/app/admin/impact" className="rounded-2xl border border-leaf/10 bg-white p-5 transition hover:border-fresh">
            <div className="font-display font-bold">Impact summary</div>
          </Link>
        </div>
      </Layout>
    );
  }

  // ── Donor dashboard ──────────────────────────────────────────────
  const all = posts ?? [];
  const active = all.filter((p) => p.status === "available" || p.status === "claimed");
  const awaitingPickup = all.filter((p) => p.status === "claimed");
  const collected = all.filter((p) => p.status === "collected");
  const servingsShared = collected.reduce((s, p) => s + p.servings, 0);

  return (
    <Layout>
      {/* Greeting banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="forest-gradient leaf-pattern relative overflow-hidden rounded-3xl p-6 text-cream sm:p-8"
      >
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-200/80">
              {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
              {greeting()}
              {profile.name ? `, ${profile.name.split(" ")[0]}` : ""}
            </h1>
            <p className="mt-1 text-sm text-emerald-100/75">
              {active.length > 0
                ? `You have ${active.length} active ${active.length === 1 ? "post" : "posts"}.`
                : "Share today's surplus before it spoils."}
            </p>
          </div>
          <motion.div whileTap={{ scale: 0.97 }}>
            <Link
              to="/app/posts/new"
              className="inline-flex items-center gap-2 rounded-2xl bg-turmeric px-6 py-3 font-display font-bold text-leaf-deep shadow-lg shadow-black/20 transition hover:bg-amber-400"
            >
              <PlusCircle className="h-5 w-5" /> Share surplus food
            </Link>
          </motion.div>
        </div>
      </motion.section>

      {/* Summary cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: PackageOpen, label: "Active posts", value: posts === null ? "…" : active.length, tone: "text-fresh" },
          { icon: HandHeart, label: "Awaiting pickup", value: posts === null ? "…" : awaitingPickup.length, tone: "text-turmeric" },
          { icon: Salad, label: "Collected", value: posts === null ? "…" : collected.length, tone: "text-leaf" },
          { icon: UtensilsCrossed, label: "Servings shared", value: posts === null ? "…" : servingsShared, tone: "text-fresh" },
        ].map((s) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl border border-leaf/10 bg-white p-4"
          >
            <s.icon className={`h-5 w-5 ${s.tone}`} />
            <div className="mt-2 font-display text-2xl font-extrabold text-ink">{s.value}</div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
              {s.label}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Active posts */}
      <div className="mt-8 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">Your active posts</h2>
        <Link to="/app/history" className="inline-flex items-center gap-1 text-sm font-semibold text-fresh hover:text-leaf">
          History <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {error && (
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-chilli/20 bg-chilli/5 p-4 text-sm text-chilli">
          <WifiOff className="h-5 w-5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            onClick={() => void load()}
            className="rounded-lg bg-chilli/10 px-3 py-1.5 font-semibold hover:bg-chilli/20"
          >
            Retry
          </button>
        </div>
      )}

      {posts === null && !error && (
        <div className="mt-4 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      )}

      {posts !== null && active.length === 0 && (
        <div className="mt-4 rounded-2xl border-2 border-dashed border-leaf/20 bg-white p-10 text-center">
          <UtensilsCrossed className="mx-auto h-10 w-10 text-fresh/50" />
          <p className="mt-3 font-display text-lg font-bold">Nothing waiting out there</p>
          <p className="mt-1 text-sm text-ink-soft">
            Share surplus food before it spoils — a nearby NGO can claim it in minutes.
          </p>
          <Link
            to="/app/posts/new"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-leaf px-5 py-2.5 font-display font-bold text-cream transition hover:bg-leaf-dark"
          >
            <PlusCircle className="h-4 w-4" /> Create your first post
          </Link>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {active.map((p) => (
          <PostCard key={p.id} post={p} linkTo={`/app/posts/${p.id}`} />
        ))}
      </div>
    </Layout>
  );
}
