import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Layout from "../components/Layout";
import LocationPicker from "../components/LocationPicker";
import { StatusBadge } from "../components/PostCard";
import { api, ApiError } from "../lib/api";
import { getSocket } from "../lib/socket";
import { fmtDateTime } from "../lib/format";
import type { PostDto } from "../types-shared";
import { useAuth } from "../auth/AuthContext";

export default function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const [post, setPost] = useState<PostDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [code, setCode] = useState("");
  const [claimConfirm, setClaimConfirm] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showReject, setShowReject] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    setError(null);
    try {
      setPost(await api<PostDto>(`/api/posts/${id}`));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to load post");
    }
  }
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Live updates: join the post room; any status change reloads the page data.
  useEffect(() => {
    let s: ReturnType<typeof getSocket> extends Promise<infer T> ? T : never;
    let alive = true;
    void getSocket().then((socket) => {
      if (!alive) return;
      s = socket;
      socket.emit("join:post", id);
      socket.on("post:update", (p: { postId?: string }) => {
        if (p.postId === id) void load();
      });
    });
    return () => {
      alive = false;
      s?.off("post:update");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function uploadPhoto(file: File) {
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const user = (await import("../lib/firebase")).auth.currentUser;
      const token = await user!.getIdToken();
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/posts/${id}/photo`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new ApiError(res.status, data?.error?.code, data?.error?.message);
      setNotice("Photo uploaded.");
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/posts/${id}/cancel`, {
        method: "POST",
        body: post?.status === "claimed" ? { reason: cancelReason } : {},
      });
      await load();
      setShowCancel(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Cancel failed");
    } finally {
      setBusy(false);
    }
  }

  async function claim() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/posts/${id}/claim`, { method: "POST" });
      setClaimConfirm(false);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Claim failed");
      await load(); // refresh — someone else may have claimed it
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/posts/${id}/verify-code`, { method: "POST", body: { code } });
      setNotice("Marked as collected — thank you!");
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Verification failed");
    } finally {
      setBusy(false);
    }
  }

  async function releaseClaim() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/posts/${id}/release`, { method: "POST" });
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Release failed");
    } finally {
      setBusy(false);
    }
  }

  async function rejectFood() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/posts/${id}/reject`, { method: "POST", body: { reason: rejectReason } });
      await load();
      setShowReject(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Reject failed");
    } finally {
      setBusy(false);
    }
  }

  async function markCollected() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/posts/${id}/collect`, { method: "POST" });
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  if (error && !post) {
    return (
      <Layout>
        <p className="text-red-600">{error}</p>
        <Link to="/app" className="text-green-700 underline">Back to dashboard</Link>
      </Layout>
    );
  }
  if (!post) return <Layout><p className="text-stone-500">Loading…</p></Layout>;

  const isDonor = profile?.role === "donor";
  const isNgo = profile?.role === "ngo" || profile?.role === "admin";
  const myClaim = post.claim && isNgo ? post.claim : null;
  const donorClaimView = isDonor && post.claim;

  return (
    <Layout>
      <Link to="/app" className="text-sm text-green-700 underline">← Dashboard</Link>
      <div className="mt-2 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{post.title}</h1>
          <p className="text-stone-600">
            {post.isVeg ? "Vegetarian" : "Non-vegetarian"} · {post.servings} servings
            {post.donorName && ` · by ${post.donorName}`}
          </p>
        </div>
        <StatusBadge status={post.status} />
      </div>

      {post.photoUrl ? (
        <img src={post.photoUrl} alt={post.title} className="mt-4 w-full rounded-xl object-cover" />
      ) : (
        <div className="mt-4 flex h-40 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white text-4xl">
          🍲
        </div>
      )}
      {isDonor && !["cancelled", "collected", "expired"].includes(post.status) && (
        <>
          <button onClick={() => fileRef.current?.click()} disabled={busy}
            className="mt-2 text-sm text-green-700 underline">
            {post.photoUrl ? "Replace photo" : "Add photo"}
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadPhoto(f); e.target.value = ""; }} />
        </>
      )}

      <dl className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-stone-200 bg-white p-4 text-sm sm:grid-cols-2">
        <div><dt className="text-stone-500">Prepared</dt><dd>{fmtDateTime(post.preparedAt)}</dd></div>
        <div><dt className="text-stone-500">Pickup deadline</dt><dd className="font-medium">{fmtDateTime(post.pickupDeadline)}</dd></div>
        {post.address && <div className="sm:col-span-2"><dt className="text-stone-500">Pickup address</dt><dd>{post.address}</dd></div>}
        {post.donorPhone && <div><dt className="text-stone-500">Contact phone</dt><dd>{post.donorPhone}</dd></div>}
      </dl>

      {/* ── NGO view: claim button / claim details ── */}
      {isNgo && post.status === "available" && (
        <div className="mt-4">
          {!claimConfirm ? (
            <button onClick={() => setClaimConfirm(true)}
              className="w-full rounded-lg bg-green-600 py-3 font-semibold text-white hover:bg-green-700">
              Claim this food
            </button>
          ) : (
            <div className="rounded-xl border border-green-300 bg-green-50 p-4">
              <p className="text-sm">Confirm you can collect this food before the deadline?</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => void claim()} disabled={busy}
                  className="rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50">
                  Yes, claim it
                </button>
                <button onClick={() => setClaimConfirm(false)} className="px-4 py-2 text-stone-600">Cancel</button>
              </div>
            </div>
          )}
        </div>
      )}

      {isNgo && post.status === "claimed" && post.claim && (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <h2 className="font-semibold text-blue-900">
              {myClaim ? "Your claim — pickup details" : `Claimed by ${post.claim.ngoName ?? "another NGO"}`}
            </h2>
            {myClaim?.pickupCode && (
              <p className="mt-2 text-lg">
                Pickup code: <strong className="font-mono text-2xl tracking-widest">{myClaim.pickupCode}</strong>
              </p>
            )}
            {post.address && <p className="mt-1 text-sm">📍 {post.address}</p>}
            {post.donorPhone && (
              <p className="mt-1 text-sm">
                📞 <a className="text-green-700 underline" href={`tel:${post.donorPhone}`}>{post.donorPhone}</a>
              </p>
            )}
            {post.latitude && post.longitude && (
              <a
                className="mt-2 inline-block text-sm text-green-700 underline"
                href={`https://www.google.com/maps/dir/?api=1&destination=${post.latitude},${post.longitude}`}
                target="_blank" rel="noreferrer"
              >
                Get directions →
              </a>
            )}
          </div>
          {myClaim && (
            <div className="flex flex-wrap gap-2">
              <button onClick={() => void markCollected()} disabled={busy}
                className="rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50">
                Mark collected
              </button>
              <button onClick={() => void releaseClaim()} disabled={busy}
                className="rounded-lg border border-stone-300 px-4 py-2 hover:bg-stone-50 disabled:opacity-50">
                Release claim
              </button>
              {!showReject ? (
                <button onClick={() => setShowReject(true)}
                  className="rounded-lg border border-red-300 px-4 py-2 text-red-700 hover:bg-red-50">
                  Food unsafe — reject
                </button>
              ) : (
                <div className="w-full rounded-xl border border-red-200 bg-red-50 p-4">
                  <input
                    required minLength={3}
                    placeholder="Reason (e.g. food was spoiled)"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="mb-2 w-full rounded-md border border-red-300 px-3 py-2"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => void rejectFood()} disabled={busy || rejectReason.trim().length < 3}
                      className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50">
                      Confirm reject
                    </button>
                    <button onClick={() => setShowReject(false)} className="px-4 py-2 text-stone-600">Back</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Donor view: claimed → enter pickup code ── */}
      {donorClaimView && post.status === "claimed" && (
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
          <h2 className="font-semibold text-blue-900">Claimed by {post.claim!.ngoName ?? "an NGO"}</h2>
          <p className="mt-1 text-sm text-blue-800">
            At pickup, ask the NGO for the 4-digit code and enter it here.
          </p>
          <div className="mt-3 flex gap-2">
            <input
              inputMode="numeric"
              maxLength={4}
              placeholder="••••"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="w-28 rounded-md border border-stone-300 px-3 py-2 text-center font-mono text-xl tracking-[0.3em]"
            />
            <button onClick={() => void verifyCode()} disabled={busy || code.length !== 4}
              className="rounded-md bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50">
              Confirm pickup
            </button>
          </div>
        </div>
      )}

      <div className="mt-4">
        <h3 className="mb-1 text-sm font-medium text-stone-600">Pickup pin</h3>
        <LocationPicker lat={post.latitude} lng={post.longitude} onChange={() => {}} />
      </div>

      {notice && <p className="mt-3 text-sm text-green-700">{notice}</p>}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {isDonor && ["available", "claimed"].includes(post.status) && (
        <div className="mt-6">
          {!showCancel ? (
            <button onClick={() => setShowCancel(true)}
              className="rounded-lg border border-red-300 px-4 py-2 text-red-700 hover:bg-red-50">
              Cancel this post
            </button>
          ) : (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              {post.status === "claimed" && (
                <input
                  required
                  placeholder="Reason for cancelling (required — NGO is notified)"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="mb-2 w-full rounded-md border border-red-300 px-3 py-2"
                />
              )}
              <div className="flex gap-2">
                <button onClick={() => void cancel()} disabled={busy || (post.status === "claimed" && cancelReason.trim().length < 3)}
                  className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50">
                  Confirm cancel
                </button>
                <button onClick={() => setShowCancel(false)} className="px-4 py-2 text-stone-600">Keep post</button>
              </div>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
