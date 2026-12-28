import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { api, ApiError } from "../lib/api";
import { fmtDateTime } from "../lib/format";

interface NgoRow {
  id: string;
  userId: string;
  organisation: string;
  contactPerson: string | null;
  address: string | null;
  registrationDetails: string | null;
  status: string;
  reason: string | null;
  createdAt: number;
  userName: string | null;
  userEmail: string | null;
}

export default function AdminNgOs() {
  const [ngos, setNgos] = useState<NgoRow[] | null>(null);
  const [filter, setFilter] = useState("pending");
  const [error, setError] = useState<string | null>(null);
  const [rejectFor, setRejectFor] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setError(null);
    try {
      const d = await api<{ ngos: NgoRow[] }>(`/api/admin/ngos?status=${filter}`);
      setNgos(d.ngos);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to load");
    }
  }
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function decide(id: string, status: "approved" | "rejected", why?: string) {
    setBusy(true);
    try {
      await api(`/api/admin/ngos/${id}`, { method: "PATCH", body: { status, reason: why } });
      setRejectFor(null);
      setReason("");
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Layout>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">NGO approvals</h1>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}
          className="rounded-md border border-stone-300 px-3 py-1.5 text-sm">
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="all">All</option>
        </select>
      </div>
      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {ngos === null && !error && <p className="mt-4 text-stone-500">Loading…</p>}
      {ngos !== null && ngos.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          No NGOs in this state.
        </p>
      )}
      <div className="mt-4 space-y-3">
        {ngos?.map((n) => (
          <div key={n.id} className="rounded-xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold">{n.organisation}</h3>
                <p className="text-sm text-stone-600">
                  {n.contactPerson && `${n.contactPerson} · `}
                  {n.userName ?? n.userEmail ?? n.userId}
                </p>
                {n.address && <p className="text-sm text-stone-500">{n.address}</p>}
                {n.registrationDetails && (
                  <p className="text-sm text-stone-500">Reg: {n.registrationDetails}</p>
                )}
                <p className="mt-1 text-xs text-stone-400">Applied {fmtDateTime(n.createdAt)}</p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                n.status === "approved" ? "bg-green-100 text-green-800"
                : n.status === "rejected" ? "bg-red-100 text-red-800"
                : "bg-amber-100 text-amber-800"}`}>
                {n.status}
              </span>
            </div>
            {n.reason && <p className="mt-2 text-sm text-red-700">Reason: {n.reason}</p>}
            {n.status === "pending" && (
              <div className="mt-3">
                {rejectFor === n.id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      autoFocus
                      placeholder="Rejection reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="flex-1 rounded-md border border-red-300 px-3 py-1.5 text-sm"
                    />
                    <button disabled={busy || reason.trim().length < 3}
                      onClick={() => void decide(n.id, "rejected", reason.trim())}
                      className="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white disabled:opacity-50">
                      Confirm reject
                    </button>
                    <button onClick={() => setRejectFor(null)} className="text-sm text-stone-500">Back</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button disabled={busy} onClick={() => void decide(n.id, "approved")}
                      className="rounded-md bg-green-600 px-4 py-1.5 text-sm text-white hover:bg-green-700 disabled:opacity-50">
                      Approve
                    </button>
                    <button disabled={busy} onClick={() => setRejectFor(n.id)}
                      className="rounded-md border border-red-300 px-4 py-1.5 text-sm text-red-700 hover:bg-red-50">
                      Reject
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </Layout>
  );
}
