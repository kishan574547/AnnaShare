import { useEffect, useState } from "react";
import Layout from "../components/Layout";

interface Impact {
  servingsCollected: number;
  postsCompleted: number;
  claimsCollected: number;
  avgTimeToClaimMs: number | null;
}

export default function AdminImpact() {
  const [data, setData] = useState<Impact | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/impact`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setError("Failed to load impact stats"));
  }, []);

  const avgHours = data?.avgTimeToClaimMs != null
    ? (data.avgTimeToClaimMs / 3_600_000).toFixed(1)
    : null;

  return (
    <Layout>
      <h1 className="text-2xl font-bold">Impact summary</h1>
      {error && <p className="mt-4 text-red-600">{error}</p>}
      {!data && !error && <p className="mt-4 text-stone-500">Loading…</p>}
      {data && (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-stone-200 bg-white p-6 text-center">
            <div className="text-3xl font-bold text-green-700">{data.servingsCollected.toLocaleString()}</div>
            <div className="mt-1 text-sm text-stone-500">Servings collected</div>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-6 text-center">
            <div className="text-3xl font-bold text-green-700">{data.postsCompleted}</div>
            <div className="mt-1 text-sm text-stone-500">Posts completed</div>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-6 text-center">
            <div className="text-3xl font-bold text-green-700">
              {avgHours !== null ? `${avgHours}h` : "—"}
            </div>
            <div className="mt-1 text-sm text-stone-500">Avg time to claim</div>
          </div>
        </div>
      )}
      <p className="mt-4 text-xs text-stone-400">
        Computed from real collected claims and completed posts only.
      </p>
    </Layout>
  );
}
