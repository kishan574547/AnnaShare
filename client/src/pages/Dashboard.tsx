import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { api, ApiError } from "../lib/api";
import Layout from "../components/Layout";
import PostCard from "../components/PostCard";
import type { PostDto } from "../types-shared";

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
      setError(e instanceof ApiError ? e.message : "Failed to load");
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
        <h1 className="text-2xl font-bold">NGO dashboard</h1>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link to="/app/available" className="rounded-xl border border-stone-200 bg-white p-5 hover:border-green-400">
            <div className="font-semibold">Available food</div>
            <p className="mt-1 text-sm text-stone-600">Browse and claim surplus food near you.</p>
          </Link>
          <Link to="/app/ngo/verify" className="rounded-xl border border-stone-200 bg-white p-5 hover:border-green-400">
            <div className="font-semibold">Verification status</div>
            <p className="mt-1 text-sm text-stone-600">Submit or check your NGO verification.</p>
          </Link>
          <Link to="/app/claims" className="rounded-xl border border-stone-200 bg-white p-5 hover:border-green-400">
            <div className="font-semibold">My claims</div>
            <p className="mt-1 text-sm text-stone-600">Active and past claims with pickup codes.</p>
          </Link>
        </div>
      </Layout>
    );
  }

  if (profile.role === "admin") {
    return (
      <Layout>
        <h1 className="text-2xl font-bold">Admin dashboard</h1>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link to="/app/admin/ngos" className="rounded-xl border border-stone-200 bg-white p-5 hover:border-green-400">
            <div className="font-semibold">NGO approvals</div>
          </Link>
          <Link to="/app/admin/posts" className="rounded-xl border border-stone-200 bg-white p-5 hover:border-green-400">
            <div className="font-semibold">All posts</div>
          </Link>
          <Link to="/app/admin/impact" className="rounded-xl border border-stone-200 bg-white p-5 hover:border-green-400">
            <div className="font-semibold">Impact summary</div>
          </Link>
        </div>
        <p className="mt-4 text-sm text-stone-500">Admin screens are built in Phase 5.</p>
      </Layout>
    );
  }

  // Donor dashboard
  const active = (posts ?? []).filter((p) => p.status === "available" || p.status === "claimed");
  const collected = (posts ?? []).filter((p) => p.status === "collected");
  const servingsShared = collected.reduce((s, p) => s + p.servings, 0);

  return (
    <Layout>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Donor dashboard</h1>
        <Link
          to="/app/posts/new"
          className="rounded-lg bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700"
        >
          + New food post
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        {[
          ["Active posts", active.length],
          ["Collected", collected.length],
          ["Servings shared", servingsShared],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-xl border border-stone-200 bg-white p-4 text-center">
            <div className="text-2xl font-bold text-green-700">{value}</div>
            <div className="text-xs text-stone-500">{label}</div>
          </div>
        ))}
      </div>

      <h2 className="mt-6 mb-2 font-semibold">Your active posts</h2>
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error} <button className="underline" onClick={() => void load()}>Retry</button>
        </div>
      )}
      {posts === null && !error && <p className="text-stone-500">Loading…</p>}
      {posts !== null && active.length === 0 && (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-stone-500">No active posts — share surplus food before it spoils.</p>
          <Link to="/app/posts/new" className="mt-3 inline-block text-green-700 underline">
            Create your first post
          </Link>
        </div>
      )}
      <div className="space-y-3">
        {active.map((p) => (
          <PostCard key={p.id} post={p} linkTo={`/app/posts/${p.id}`} />
        ))}
      </div>
      <Link to="/app/history" className="mt-4 inline-block text-sm text-green-700 underline">
        View history →
      </Link>
    </Layout>
  );
}
