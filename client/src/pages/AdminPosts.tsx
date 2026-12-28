import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { api, ApiError } from "../lib/api";
import { fmtDateTime } from "../lib/format";
import type { PostStatus } from "../types-shared";

interface AdminPost {
  id: string;
  title: string;
  isVeg: boolean;
  servings: number;
  status: PostStatus;
  pickupDeadline: number;
  createdAt: number;
  donorName: string | null;
  photoUrl: string | null;
}

export default function AdminPosts() {
  const [posts, setPosts] = useState<AdminPost[] | null>(null);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const d = await api<{ posts: AdminPost[] }>(
        `/api/admin/posts${filter ? `?status=${filter}` : ""}`
      );
      setPosts(d.posts);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to load");
    }
  }
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function hide(id: string) {
    const reason = window.prompt("Reason for hiding this post?");
    if (reason === null) return;
    setBusy(id);
    try {
      await api(`/api/admin/posts/${id}/hide`, { method: "POST", body: { reason } });
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Hide failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Layout>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">All posts</h1>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}
          className="rounded-md border border-stone-300 px-3 py-1.5 text-sm">
          <option value="">All statuses</option>
          {["available", "claimed", "collected", "cancelled", "expired"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {posts === null && !error && <p className="mt-4 text-stone-500">Loading…</p>}
      {posts !== null && posts.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          No posts.
        </p>
      )}
      <div className="mt-4 space-y-3">
        {posts?.map((p) => (
          <div key={p.id} className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-4">
            {p.photoUrl ? (
              <img src={p.photoUrl} alt="" className="h-14 w-14 rounded-lg object-cover" />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-green-50 text-xl">🍲</div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="truncate font-semibold">{p.title}</h3>
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs capitalize">{p.status}</span>
              </div>
              <p className="text-sm text-stone-600">
                {p.isVeg ? "Veg" : "Non-veg"} · {p.servings} servings · by {p.donorName ?? "unknown"}
              </p>
              <p className="text-xs text-stone-400">
                deadline {fmtDateTime(p.pickupDeadline)} · posted {fmtDateTime(p.createdAt)}
              </p>
            </div>
            {["available", "claimed"].includes(p.status) && (
              <button
                disabled={busy === p.id}
                onClick={() => void hide(p.id)}
                className="shrink-0 rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                Hide
              </button>
            )}
          </div>
        ))}
      </div>
    </Layout>
  );
}
