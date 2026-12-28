import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import { api, ApiError } from "../lib/api";
import { fmtDateTime } from "../lib/format";
import type { PostStatus } from "../types-shared";

interface ClaimDto {
  claimId: string;
  status: string;
  pickupCode: string;
  claimedAt: number;
  collectedAt: number | null;
  post: {
    id: string;
    title: string;
    isVeg: boolean;
    servings: number;
    status: PostStatus;
    pickupDeadline: number;
    address: string;
    latitude: number;
    longitude: number;
    donorName: string | null;
    donorPhone: string | null;
  };
}

export default function MyClaims() {
  const [claims, setClaims] = useState<ClaimDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const d = await api<{ claims: ClaimDto[] }>("/api/claims");
      setClaims(d.claims);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to load claims");
    }
  }
  useEffect(() => {
    void load();
  }, []);

  const active = (claims ?? []).filter((c) => c.status === "active");
  const past = (claims ?? []).filter((c) => c.status !== "active");

  return (
    <Layout>
      <h1 className="text-2xl font-bold">My claims</h1>
      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error} <button className="underline" onClick={() => void load()}>Retry</button>
        </div>
      )}
      {claims === null && !error && <p className="mt-4 text-stone-500">Loading…</p>}
      {claims !== null && claims.length === 0 && (
        <div className="mt-6 rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-stone-500">No claims yet.</p>
          <Link to="/app/available" className="mt-3 inline-block text-green-700 underline">
            Browse available food →
          </Link>
        </div>
      )}

      {active.map((c) => (
        <div key={c.claimId} className="mt-4 rounded-xl border-2 border-green-500 bg-white p-4">
          <div className="flex items-start justify-between">
            <div>
              <Link to={`/app/posts/${c.post.id}`} className="font-semibold text-green-800 underline">
                {c.post.title}
              </Link>
              <p className="text-sm text-stone-600">
                {c.post.isVeg ? "Veg" : "Non-veg"} · {c.post.servings} servings · deadline {fmtDateTime(c.post.pickupDeadline)}
              </p>
            </div>
            <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">ACTIVE</span>
          </div>
          <div className="mt-3 rounded-lg bg-blue-50 p-3">
            <p className="text-sm text-blue-800">
              Pickup code — tell the donor at handover:{" "}
              <strong className="font-mono text-xl tracking-widest">{c.pickupCode}</strong>
            </p>
            <p className="mt-1 text-sm">📍 {c.post.address}</p>
            {c.post.donorPhone && (
              <p className="text-sm">
                📞 <a className="text-green-700 underline" href={`tel:${c.post.donorPhone}`}>{c.post.donorPhone}</a>
                {c.post.donorName && ` (${c.post.donorName})`}
              </p>
            )}
            <a
              className="mt-1 inline-block text-sm text-green-700 underline"
              href={`https://www.google.com/maps/dir/?api=1&destination=${c.post.latitude},${c.post.longitude}`}
              target="_blank" rel="noreferrer"
            >
              Get directions →
            </a>
          </div>
          <div className="mt-3 flex gap-2">
            <Link to={`/app/posts/${c.post.id}`}
              className="rounded-md bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700">
              Open post
            </Link>
          </div>
        </div>
      ))}

      {past.length > 0 && <h2 className="mt-6 mb-2 font-semibold text-stone-600">History</h2>}
      <div className="space-y-3">
        {past.map((c) => (
          <div key={c.claimId} className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4">
            <div>
              <Link to={`/app/posts/${c.post.id}`} className="font-medium text-stone-800 hover:underline">
                {c.post.title}
              </Link>
              <p className="text-xs text-stone-500 capitalize">
                {c.status} · claimed {fmtDateTime(c.claimedAt)}
              </p>
            </div>
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-stone-600">
              {c.status}
            </span>
          </div>
        ))}
      </div>
    </Layout>
  );
}
