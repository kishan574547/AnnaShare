import { useState, type FormEvent } from "react";
import Layout from "../components/Layout";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../auth/AuthContext";

interface Verification {
  status: "none" | "pending" | "approved" | "rejected";
  reason?: string | null;
  organisation?: string;
}

export default function NgoVerify() {
  const { refreshProfile } = useAuth();
  const [v, setV] = useState<Verification | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [org, setOrg] = useState("");
  const [contact, setContact] = useState("");
  const [address, setAddress] = useState("");
  const [reg, setReg] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setV(await api<Verification>("/api/ngo/verification"));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to load");
    } finally {
      setLoaded(true);
    }
  }
  if (!loaded) {
    void load();
    return <Layout><p className="text-stone-500">Loading…</p></Layout>;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api("/api/ngo/verification", {
        method: "POST",
        body: {
          organisation: org,
          contactPerson: contact || undefined,
          address: address || undefined,
          registrationDetails: reg || undefined,
        },
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Submit failed");
    } finally {
      setBusy(false);
    }
  }

  const banner =
    v?.status === "pending" ? "bg-amber-50 text-amber-800 border-amber-200"
    : v?.status === "approved" ? "bg-green-50 text-green-800 border-green-200"
    : v?.status === "rejected" ? "bg-red-50 text-red-800 border-red-200"
    : "bg-stone-50 text-stone-700 border-stone-200";

  return (
    <Layout>
      <h1 className="text-2xl font-bold">NGO verification</h1>
      {v && v.status !== "none" && (
        <div className={`mt-4 rounded-lg border p-3 text-sm ${banner}`}>
          {v.status === "pending" && "Your application is pending admin review."}
          {v.status === "approved" && "Verified! You can now claim food posts."}
          {v.status === "rejected" && `Rejected${v.reason ? `: ${v.reason}` : "."} You may resubmit below.`}
        </div>
      )}
      {(v?.status === "none" || v?.status === "rejected") && (
        <form onSubmit={submit} className="mt-4 max-w-lg space-y-3 rounded-xl border border-stone-200 bg-white p-5">
          <input required placeholder="Organisation name" value={org}
            onChange={(e) => setOrg(e.target.value)}
            className="w-full rounded-md border border-stone-300 px-3 py-2" />
          <input placeholder="Contact person" value={contact}
            onChange={(e) => setContact(e.target.value)}
            className="w-full rounded-md border border-stone-300 px-3 py-2" />
          <input placeholder="Organisation address" value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-md border border-stone-300 px-3 py-2" />
          <textarea placeholder="Registration details (NGO/DCPR number etc.)" value={reg}
            onChange={(e) => setReg(e.target.value)} rows={3}
            className="w-full rounded-md border border-stone-300 px-3 py-2" />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button disabled={busy}
            className="rounded-md bg-green-600 px-5 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50">
            {busy ? "Submitting…" : "Submit for verification"}
          </button>
        </form>
      )}
      <button onClick={() => void refreshProfile()} className="mt-4 text-sm text-stone-500 underline">
        Refresh status
      </button>
    </Layout>
  );
}
