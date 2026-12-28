// Admin routes — NGO approvals and post moderation.
// Every route requires role === 'admin'. Admin is NEVER self-assignable:
// the role is set manually in Firestore by the project owner.
import { Router } from "express";
import { z } from "zod";
import { Timestamp } from "firebase-admin/firestore";
import type { DocumentData } from "firebase-admin/firestore";
import { db } from "../firebase.js";
import { requireRole } from "../middleware/auth.js";
import { emitPostUpdate } from "../events.js";
import { isExpired, toMillis } from "../utils.js";

export const adminRouter = Router();

const verifications = () => db.collection("ngo_verifications");
const profiles = () => db.collection("profiles");
const posts = () => db.collection("food_posts");
const claims = () => db.collection("claims");
const history = () => db.collection("status_history");

// ── GET /api/admin/ngos?status=pending|approved|rejected|all ──────────
adminRouter.get("/admin/ngos", ...requireRole("admin"), async (req, res) => {
  const status = (req.query.status as string) ?? "pending";
  let snap;
  if (status === "all") {
    snap = await verifications().get();
  } else {
    snap = await verifications().where("status", "==", status).get();
  }
  const out = await Promise.all(
    snap.docs.map(async (d) => {
      const data = d.data();
      const user = await profiles().doc(data.userId).get();
      return {
        id: d.id,
        userId: data.userId,
        organisation: data.organisation,
        contactPerson: data.contactPerson ?? null,
        address: data.address ?? null,
        registrationDetails: data.registrationDetails ?? null,
        status: data.status,
        reason: data.reason ?? null,
        reviewedAt: data.reviewedAt ? toMillis(data.reviewedAt as never) : null,
        createdAt: toMillis(data.createdAt as never),
        userName: user.data()?.name ?? null,
        userEmail: user.data()?.email ?? null,
      };
    })
  );
  out.sort((a, b) => b.createdAt - a.createdAt);
  res.json({ ngos: out });
});

// ── PATCH /api/admin/ngos/:id — approve or reject with reason ─────────
const decideSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  reason: z.string().trim().max(500).optional(),
});
adminRouter.patch("/admin/ngos/:id", ...requireRole("admin"), async (req, res) => {
  const parsed = decideSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: "status must be approved|rejected" } });
  }
  if (parsed.data.status === "rejected" && !parsed.data.reason?.trim()) {
    return res.status(400).json({ error: { code: "REASON_REQUIRED", message: "Rejection needs a reason" } });
  }
  const ref = verifications().doc(req.params.id);
  const snap = await ref.get();
  if (!snap.exists) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Verification not found" } });

  await ref.update({
    status: parsed.data.status,
    reason: parsed.data.reason?.trim() || null,
    reviewedBy: req.uid,
    reviewedAt: Timestamp.now(),
  });
  res.json({ ok: true, status: parsed.data.status });
});

// ── GET /api/admin/posts — every post, any status ─────────────────────
adminRouter.get("/admin/posts", ...requireRole("admin"), async (req, res) => {
  const status = req.query.status as string | undefined;
  let snap;
  if (status) {
    snap = await posts().where("status", "==", status).get();
  } else {
    snap = await posts().get();
  }
  const out = await Promise.all(
    snap.docs.map(async (d) => {
      const p = d.data();
      const donor = await profiles().doc(p.donorId).get();
      return {
        id: d.id,
        title: p.title,
        isVeg: p.isVeg,
        servings: p.servings,
        status: isExpired({ status: p.status, pickupDeadline: p.pickupDeadline }) ? "expired" : p.status,
        pickupDeadline: toMillis(p.pickupDeadline),
        createdAt: toMillis(p.createdAt),
        donorName: donor.data()?.name ?? null,
        photoUrl: p.photoUrl ?? null,
      };
    })
  );
  out.sort((a, b) => b.createdAt - a.createdAt);
  res.json({ posts: out });
});

// ── POST /api/admin/posts/:id/hide — moderator closes an abusive post ──
adminRouter.post("/admin/posts/:id/hide", ...requireRole("admin"), async (req, res) => {
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
  const snap = await posts().doc(req.params.id).get();
  if (!snap.exists) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found" } });
  const p = snap.data()!;
  if (["cancelled", "collected", "expired"].includes(p.status)) {
    return res.status(409).json({ error: { code: "NOT_ACTIVE", message: "Post already closed" } });
  }
  const batch = db.batch();
  batch.update(snap.ref, { status: "cancelled", claimedBy: null });
  // Close any active claim too.
  const claimSnap = await claims()
    .where("postId", "==", snap.id)
    .where("status", "==", "active")
    .limit(1)
    .get();
  if (!claimSnap.empty) batch.update(claimSnap.docs[0].ref, { status: "cancelled" });
  await batch.commit();
  await history().add({
    postId: snap.id, oldStatus: p.status, newStatus: "cancelled",
    changedBy: req.uid, reason: reason || "Hidden by admin", createdAt: Timestamp.now(),
  });
  emitPostUpdate(snap.id, { status: "cancelled", reason: reason || "Hidden by admin", donorId: p.donorId });
  res.json({ ok: true });
});

// ── GET /api/impact — PUBLIC aggregate stats (no private data) ────────
// Servings collected, posts completed, average time-to-claim.
// Real data only: computed from claims + food_posts.
adminRouter.get("/impact", async (_req, res) => {
  const [claimsSnap, postsSnap] = await Promise.all([
    claims().where("status", "==", "collected").get(),
    posts().where("status", "==", "collected").get(),
  ]);

  let totalServings = 0;
  let claimDurations: number[] = [];
  const postsById = new Map<string, DocumentData>();

  for (const d of postsSnap.docs) postsById.set(d.id, d.data());
  for (const d of claimsSnap.docs) {
    const c = d.data();
    const post = postsById.get(c.postId as string);
    if (post) totalServings += post.servings ?? 0;
    const claimedAt = toMillis(c.claimedAt as never);
    const postCreated = post ? toMillis(post.createdAt as never) : 0;
    if (claimedAt && postCreated) claimDurations.push(claimedAt - postCreated);
  }

  const avgClaimMs = claimDurations.length
    ? claimDurations.reduce((a, b) => a + b, 0) / claimDurations.length
    : null;

  res.json({
    servingsCollected: totalServings,
    postsCompleted: postsSnap.size,
    claimsCollected: claimsSnap.size,
    avgTimeToClaimMs: avgClaimMs === null ? null : Math.round(avgClaimMs),
  });
});
