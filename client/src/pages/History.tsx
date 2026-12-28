import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import PostCard from "../components/PostCard";
import { api, ApiError } from "../lib/api";
import type { PostDto } from "../types-shared";

type Tab = "all" | "collected" | "cancelled" | "expired";

export default function History() {
  const [posts, setPosts] = useState<PostDto[] | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ posts: PostDto[] }>("/api/posts?scope=mine")
      .then((d) => setPosts(d.posts))
      .catch((e) => setError(e instanceof ApiError ? e.message : "Failed to load"));
  }, []);

  const filtered = (posts ?? []).filter((p) =>
    tab === "all" ? true : p.status === tab
  );

  return (
    <Layout>
      <h1 className="text-2xl font-bold">History</h1>
      <div className="mt-4 flex gap-2">
        {(["all", "collected", "cancelled", "expired"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-full px-3 py-1 text-sm capitalize ${tab === t ? "bg-green-600 text-white" : "bg-white border border-stone-300"}`}>
            {t}
          </button>
        ))}
      </div>
      {error && <p className="mt-4 text-red-600">{error}</p>}
      {posts === null && !error && <p className="mt-4 text-stone-500">Loading…</p>}
      {posts !== null && filtered.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          Nothing here yet.
        </p>
      )}
      <div className="mt-4 space-y-3">
        {filtered.map((p) => (
          <PostCard key={p.id} post={p} linkTo={`/app/posts/${p.id}`} />
        ))}
      </div>
    </Layout>
  );
}
