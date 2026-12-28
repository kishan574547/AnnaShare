import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import PostCard from "../components/PostCard";
import PostsMap from "../components/PostsMap";
import { api, ApiError } from "../lib/api";
import type { PostDto } from "../types-shared";

// NGO view: list + map of available posts, sorted by deadline.
// Desktop: list left, map right. Phone: toggle between them.
export default function Available() {
  const [posts, setPosts] = useState<PostDto[] | null>(null);
  const [vegOnly, setVegOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "map">("list");

  async function load() {
    setError(null);
    try {
      const data = await api<{ posts: PostDto[] }>(
        `/api/posts?scope=available${vegOnly ? "&veg=true" : ""}`
      );
      setPosts(data.posts);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to load posts");
    }
  }
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vegOnly]);

  return (
    <Layout>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Available food</h1>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} />
            Vegetarian only
          </label>
          {/* Phone toggle */}
          <div className="flex rounded-lg border border-stone-300 sm:hidden">
            {(["list", "map"] as const).map((v) => (
              <button key={v} onClick={() => setView(v)}
                className={`px-3 py-1.5 text-sm capitalize ${view === v ? "bg-green-600 text-white" : "bg-white"}`}>
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}{" "}
          {error.includes("not verified") ? (
            <a href="/app/ngo/verify" className="underline">Complete verification →</a>
          ) : (
            <button className="underline" onClick={() => void load()}>Retry</button>
          )}
        </div>
      )}
      {posts === null && !error && <p className="mt-4 text-stone-500">Loading…</p>}
      {posts !== null && posts.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          No food available right now. Check back soon!
        </p>
      )}

      {posts && posts.length > 0 && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {/* List — hidden on phone when map view is active */}
          <div className={`space-y-3 ${view === "map" ? "hidden sm:block" : ""}`}>
            {posts.map((p) => (
              <PostCard key={p.id} post={p} linkTo={`/app/posts/${p.id}`} />
            ))}
          </div>
          {/* Map — hidden on phone when list view is active */}
          <div className={view === "list" ? "hidden sm:block" : ""}>
            <PostsMap posts={posts} height={480} />
            <p className="mt-1 text-xs text-stone-500">
              Approximate locations only — exact address is shared after you claim.
            </p>
          </div>
        </div>
      )}
    </Layout>
  );
}
