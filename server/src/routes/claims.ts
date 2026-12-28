// Claims, pickup codes, verify-code, reject, release, my-claims.
//
// THE critical guarantee: POST /posts/:id/claim runs inside a Firestore
// transaction. Firestore guarantees serialisable writes on contended
// documents, so two NGOs claiming the same post can never both win —
// the loser gets ALREADY_CLAIMED (409).
import { Router } from "express";
import { z } from "zod";
import { Timestamp } from "firebase-admin/firestore";
import type { DocumentData, Transaction } from "firebase-admin/firestore";
import { db } from "../firebase.js";
import { requireAuth, loadProfile, requireRole } from "../middleware/auth.js";
import { emitPostUpdate } from "../events.js";
import { isExpired, toMillis, postFromDoc } from "../utils.js";
import type { FoodPost } from "../types.js";

export const claimsRouter = Router();

const posts = () => db.collection("food_posts");
const claims = () => db.collection("claims");
const profiles = () => db.collection("profiles");
const verifications = () => db.collection("ngo_verifications");
const history = () => db.collection("status_history");
const attempts = () => db.collection("pickup_attempts");

// Error that carries an HTTP status + machine code out of transactions.
class ApiFail extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

async function getPost(id: string): Promise<FoodPost | null> {
  const snap = await posts().doc(id).get();
  return snap.exists ? postFromDoc(snap.id, snap.data()!) : null;
}

async function activeClaim(postId: string) {
  const snap = await claims()
    .where("postId", "==", postId)
    .where("status", "==", "active")
    .limit(1)
    .get();
  return snap.empty ? null : snap.docs[0];
}

async function addHistoryTx(
  tx: Transaction,
  postId: string,
  oldStatus: string | null,
  newStatus: string,
  changedBy: string,
  reason?: string
) {
  tx.set(history().doc(), {
    postId, oldStatus, newStatus, changedBy,
    reason: reason ?? null, createdAt: Timestamp.now(),
  });
}

async function addHistory(postId: string, oldStatus: string | null, newStatus: string, changedBy: string, reason?: string) {
  await history().add({
    postId, oldStatus, newStatus, changedBy,
    reason: reason ?? null, createdAt: Timestamp.now(),
  });
}

function deadlineMs(post: FoodPost): number {
  return toMillis(post.pickupDeadline as never);
}

// ── POST /api/posts/:id/claim ─────────────────────────────────────────
// Approved NGO claims an available post. Atomic transaction:
//   read post → must exist, be 'available', deadline not passed
//   read verification → must be 'approved'
//   read active claims → must be none
//   write claim + post status + history — all or nothing.
claimsRouter.post("/posts/:id/claim", ...requireRole("ngo"), async (req, res) => {
  const uid = req.uid!;
  try {
    const result = await db.runTransaction(async (tx) => {
      const postRef = posts().doc(req.params.id);
      const postSnap = await tx.get(postRef);
      if (!postSnap.exists) throw new ApiFail(404, "NOT_FOUND", "Post not found");
      const post = postSnap.data() as FoodPost & { id?: string };

      if (post.status !== "available") {
        throw new ApiFail(409, "ALREADY_CLAIMED", "This post has already been claimed");
      }
      if (isExpired(post)) {
        // Persist expiry inside the same transaction.
        tx.update(postRef, { status: "expired" });
        addHistoryTx(tx, postSnap.id, "available", "expired", "system", "Pickup deadline passed");
        throw new ApiFail(410, "DEADLINE_PASSED", "The pickup deadline has passed");
      }

      const verSnap = await tx.get(verifications().doc(uid));
      if (!verSnap.exists || verSnap.data()?.status !== "approved") {
        throw new ApiFail(403, "NGO_NOT_APPROVED", "Your NGO verification is not approved yet");
      }

      const claimSnap = await tx.get(
        claims().where("postId", "==", postSnap.id).where("status", "==", "active").limit(1)
      );
      if (!claimSnap.empty) {
        throw new ApiFail(409, "ALREADY_CLAIMED", "This post has already been claimed");
      }

      // 4-digit pickup code, server-generated only.
      const pickupCode = String(Math.floor(1000 + Math.random() * 9000));
      const claimRef = claims().doc();
      tx.set(claimRef, {
        postId: postSnap.id,
        ngoId: uid,
        pickupCode,
        status: "active",
        claimedAt: Timestamp.now(),
        collectedAt: null,
      });
      tx.update(postRef, { status: "claimed", claimedBy: uid });
      addHistoryTx(tx, postSnap.id, "available", "claimed", uid);
      return { claimId: claimRef.id, donorId: post.donorId };
    });

    emitPostUpdate(req.params.id, { status: "claimed", ngoId: uid, donorId: result.donorId });
    res.status(201).json({ claimId: result.claimId, status: "claimed" });
  } catch (e) {
    if (e instanceof ApiFail) {
      return res.status(e.status).json({ error: { code: e.code, message: e.message } });
    }
    throw e;
  }
});

// ── POST /api/posts/:id/release — claiming NGO cancels before deadline ─
claimsRouter.post("/posts/:id/release", ...requireRole("ngo"), async (req, res) => {
  const uid = req.uid!;
  const post = await getPost(req.params.id);
  if (!post) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found" } });
  if (post.status !== "claimed") {
    return res.status(409).json({ error: { code: "NOT_CLAIMED", message: "Post is not claimed" } });
  }
  if (isExpired(post)) {
    return res.status(410).json({ error: { code: "DEADLINE_PASSED", message: "Deadline passed" } });
  }
  const claim = await activeClaim(post.id);
  if (!claim || claim.data()!.ngoId !== uid) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only the claiming NGO can release" } });
  }

  const batch = db.batch();
  batch.update(posts().doc(post.id), { status: "available", claimedBy: null });
  batch.update(claim.ref, { status: "cancelled" });
  await batch.commit();
  await addHistory(post.id, "claimed", "available", uid, "NGO released claim");

  emitPostUpdate(post.id, { status: "available", ngoId: uid, donorId: post.donorId });
  res.json({ ok: true });
});

// ── POST /api/posts/:id/reject — NGO rejects unsafe food, post closes ──
const rejectSchema = z.object({ reason: z.string().trim().min(3).max(500) });
claimsRouter.post("/posts/:id/reject", ...requireRole("ngo"), async (req, res) => {
  const uid = req.uid!;
  const parsed = rejectSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: "A reason (min 3 chars) is required" } });
  }
  const post = await getPost(req.params.id);
  if (!post) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found" } });
  const claim = await activeClaim(post.id);
  if (!claim || claim.data()!.ngoId !== uid) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only the claiming NGO can reject" } });
  }

  const batch = db.batch();
  batch.update(posts().doc(post.id), { status: "cancelled", claimedBy: null });
  batch.update(claim.ref, { status: "rejected" });
  await batch.commit();
  await addHistory(post.id, "claimed", "cancelled", uid, `Unsafe food: ${parsed.data.reason}`);

  emitPostUpdate(post.id, { status: "cancelled", reason: parsed.data.reason, donorId: post.donorId, ngoId: uid });
  res.json({ ok: true });
});

// ── POST /api/posts/:id/verify-code — donor enters the 4-digit code ───
// Wrong codes: 5 failures → 15-minute block, tracked server-side in
// pickup_attempts (clients cannot reset it).
const codeSchema = z.object({ code: z.string().regex(/^\d{4}$/, "Code must be 4 digits") });
const MAX_ATTEMPTS = 5;
const BLOCK_MS = 15 * 60 * 1000;

claimsRouter.post("/posts/:id/verify-code", ...requireRole("donor"), async (req, res) => {
  const uid = req.uid!;
  const parsed = codeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Enter the 4-digit code" } });
  }
  const post = await getPost(req.params.id);
  if (!post) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found" } });
  if (post.donorId !== uid) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only the donor can verify pickup" } });
  }
  if (post.status === "collected") {
    return res.status(409).json({ error: { code: "ALREADY_COLLECTED", message: "Already marked collected" } });
  }
  if (post.status !== "claimed") {
    return res.status(409).json({ error: { code: "NOT_CLAIMED", message: "No active claim on this post" } });
  }
  if (isExpired(post)) {
    return res.status(410).json({ error: { code: "DEADLINE_PASSED", message: "The pickup deadline has passed" } });
  }
  const claim = await activeClaim(post.id);
  if (!claim) {
    return res.status(409).json({ error: { code: "NOT_CLAIMED", message: "No active claim on this post" } });
  }

  const attRef = attempts().doc(post.id); // one donor per post → postId is enough
  const attSnap = await attRef.get();
  const att = attSnap.data() ?? { failures: 0, blockedUntil: null };
  const now = Date.now();

  if (att.blockedUntil && toMillis(att.blockedUntil as never) > now) {
    const waitMin = Math.ceil((toMillis(att.blockedUntil as never) - now) / 60000);
    return res.status(429).json({
      error: { code: "TOO_MANY_ATTEMPTS", message: `Too many wrong codes — try again in ${waitMin} min` },
    });
  }

  if (att.blockedUntil && toMillis(att.blockedUntil as never) <= now) {
    // Block expired — reset the counter.
    await attRef.set({ failures: 0, blockedUntil: null, updatedAt: Timestamp.now() });
    att.failures = 0;
  }

  if (claim.data()!.pickupCode !== parsed.data.code) {
    const failures = (att.failures ?? 0) + 1;
    const blockedUntil = failures >= MAX_ATTEMPTS ? Timestamp.fromMillis(now + BLOCK_MS) : null;
    await attRef.set({ failures, blockedUntil, updatedAt: Timestamp.now() }, { merge: true });
    return res.status(400).json({
      error: {
        code: "WRONG_CODE",
        message: failures >= MAX_ATTEMPTS
          ? "Too many wrong codes — blocked for 15 minutes"
          : `Wrong code — ${MAX_ATTEMPTS - failures} tries left`,
      },
    });
  }

  // Correct code → collected. Transaction keeps post+claim consistent.
  await db.runTransaction(async (tx) => {
    tx.update(posts().doc(post.id), { status: "collected" });
    tx.update(claim.ref, { status: "collected", collectedAt: Timestamp.now() });
    addHistoryTx(tx, post.id, "claimed", "collected", uid);
    tx.delete(attRef);
  });

  emitPostUpdate(post.id, { status: "collected", ngoId: claim.data()!.ngoId, donorId: post.donorId });
  res.json({ ok: true, status: "collected" });
});

// ── POST /api/posts/:id/collect — claiming NGO confirms handover ──────
// Alternative to the donor's code entry: the NGO physically collected the
// food, so it can mark the post collected directly.
claimsRouter.post("/posts/:id/collect", ...requireRole("ngo"), async (req, res) => {
  const uid = req.uid!;
  const post = await getPost(req.params.id);
  if (!post) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found" } });
  if (post.status !== "claimed") {
    return res.status(409).json({ error: { code: "NOT_CLAIMED", message: "Post is not claimed" } });
  }
  if (isExpired(post)) {
    return res.status(410).json({ error: { code: "DEADLINE_PASSED", message: "Deadline passed" } });
  }
  const claim = await activeClaim(post.id);
  if (!claim || claim.data()!.ngoId !== uid) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only the claiming NGO can mark collected" } });
  }
  await db.runTransaction(async (tx) => {
    tx.update(posts().doc(post.id), { status: "collected" });
    tx.update(claim.ref, { status: "collected", collectedAt: Timestamp.now() });
    addHistoryTx(tx, post.id, "claimed", "collected", uid);
  });
  emitPostUpdate(post.id, { status: "collected", ngoId: uid, donorId: post.donorId });
  res.json({ ok: true, status: "collected" });
});

// ── GET /api/claims — the NGO's own claims (active first) ─────────────
claimsRouter.get("/claims", ...requireRole("ngo"), async (req, res) => {
  const uid = req.uid!;
  const snap = await claims().where("ngoId", "==", uid).get();
  const out = [];
  for (const c of snap.docs) {
    const d = c.data() as DocumentData;
    const postSnap = await posts().doc(d.postId as string).get();
    if (!postSnap.exists) continue;
    const p = postFromDoc(postSnap.id, postSnap.data()!);
    const donor = await profiles().doc(p.donorId).get();
    const donorData = donor.data() ?? {};
    out.push({
      claimId: c.id,
      status: d.status,
      pickupCode: d.pickupCode,
      claimedAt: toMillis(d.claimedAt as never),
      collectedAt: d.collectedAt ? toMillis(d.collectedAt as never) : null,
      post: {
        id: p.id,
        title: p.title,
        isVeg: p.isVeg,
        servings: p.servings,
        status: isExpired(p) ? "expired" : p.status,
        pickupDeadline: deadlineMs(p),
        // Claiming NGO may always see exact pickup details.
        address: p.address,
        latitude: p.latitude,
        longitude: p.longitude,
        donorName: donorData.name ?? null,
        donorPhone: donorData.phone ?? null,
      },
    });
  }
  out.sort((a, b) => {
    if (a.status === "active" && b.status !== "active") return -1;
    if (b.status === "active" && a.status !== "active") return 1;
    return b.claimedAt - a.claimedAt;
  });
  res.json({ claims: out });
});
