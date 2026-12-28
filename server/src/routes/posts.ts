// Food posts — CRUD, photo upload, cancel, expiry.
//
// PRIVACY RULE (enforced here, server-side):
//   - Exact `address` and donor `phone` are returned ONLY to the owning
//     donor, an admin, or the NGO holding the ACTIVE claim.
//   - Everyone else (NGOs browsing) gets approximate lat/lng only.
//   - `pickupCode` is returned ONLY to the claiming NGO (Phase 4 adds it).
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { Timestamp } from "firebase-admin/firestore";
import type { DocumentData } from "firebase-admin/firestore";
import { db } from "../firebase.js";
import { requireAuth, loadProfile, requireRole } from "../middleware/auth.js";
import { uploadPostPhoto, deletePostPhoto } from "../cloudinary.js";
import { emitPostUpdate } from "../events.js";
import { effectiveStatus, isExpired, distanceKm, toMillis, postFromDoc } from "../utils.js";
import type { FoodPost, Profile, Role } from "../types.js";

export const postsRouter = Router();

const posts = () => db.collection("food_posts");
const claims = () => db.collection("claims");
const profiles = () => db.collection("profiles");
const history = () => db.collection("status_history");

// ── Validation schemas ────────────────────────────────────────────────
const postSchema = z.object({
  title: z.string().trim().min(3).max(120),
  isVeg: z.boolean(),
  servings: z.number().int().min(1).max(10000),
  preparedAt: z.string().datetime({ offset: true }),
  pickupDeadline: z.string().datetime({ offset: true }),
  address: z.string().trim().min(5).max(300),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  safetyDeclared: z.literal(true, {
    errorMap: () => ({ message: "You must accept the food safety declaration" }),
  }),
});

const patchSchema = postSchema
  .omit({ safetyDeclared: true })
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: "Nothing to update" });

// ── Helpers ───────────────────────────────────────────────────────────
async function getPost(id: string) {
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

async function addHistory(postId: string, oldStatus: string | null, newStatus: string, changedBy: string, reason?: string) {
  await history().add({
    postId, oldStatus, newStatus, changedBy,
    reason: reason ?? null, createdAt: Timestamp.now(),
  });
}

// Lazily mark an overdue post 'expired' (no background job needed).
// Returns the post with the corrected status; persists when it changes.
async function withExpiry(post: FoodPost) {
  if (!isExpired(post)) return post;
  await posts().doc(post.id).update({ status: "expired" });
  await addHistory(post.id, post.status, "expired", "system", "Pickup deadline passed");
  return { ...post, status: "expired" as const };
}

interface Viewer {
  uid: string;
  role: Role;
  isApprovedNgo: boolean;
}

// Shapes a post for the given viewer — strips private fields when needed.
async function shapePost(post: FoodPost, viewer: Viewer) {
  const status = effectiveStatus(post);
  const isOwner = post.donorId === viewer.uid;
  const claim = await activeClaim(post.id);
  const isClaimingNgo = claim?.data()?.ngoId === viewer.uid;
  const canSeePrivate = viewer.role === "admin" || isOwner || isClaimingNgo;

  const out: Record<string, unknown> = {
    id: post.id,
    title: post.title,
    isVeg: post.isVeg,
    servings: post.servings,
    preparedAt: toMillis(post.preparedAt as never),
    pickupDeadline: toMillis(post.pickupDeadline as never),
    // Approximate location for everyone; exact address only when allowed.
    latitude: post.latitude,
    longitude: post.longitude,
    photoUrl: post.photoUrl ?? null,
    status,
    createdAt: toMillis(post.createdAt as never),
  };

  if (canSeePrivate) {
    out.address = post.address;
    const donor = await profiles().doc(post.donorId).get();
    out.donorPhone = donor.data()?.phone ?? null;
    out.donorName = donor.data()?.name ?? null;
  } else {
    // Round coords to ~110 m for unprivileged viewers.
    out.latitude = Math.round(post.latitude * 1000) / 1000;
    out.longitude = Math.round(post.longitude * 1000) / 1000;
    const donor = await profiles().doc(post.donorId).get();
    out.donorName = donor.data()?.name ?? null;
  }

  if (claim) {
    const ngo = await profiles().doc(claim.data()!.ngoId as string).get();
    out.claim = {
      id: claim.id,
      ngoName: ngo.data()?.name ?? null,
      status: claim.data()!.status,
      claimedAt: toMillis(claim.data()!.claimedAt as never),
      // Pickup code ONLY for the NGO that holds the claim.
      ...(isClaimingNgo ? { pickupCode: claim.data()!.pickupCode } : {}),
    };
  }
  return out;
}

async function isApprovedNgo(uid: string): Promise<boolean> {
  const v = await db.collection("ngo_verifications").doc(uid).get();
  return v.exists && v.data()?.status === "approved";
}

// ── GET /api/posts ────────────────────────────────────────────────────
// scope: mine (own posts) | available (approved NGOs browse) | all (admin)
postsRouter.get("/", requireAuth, loadProfile, async (req, res) => {
  const uid = req.uid!;
  const role = req.profile!.role;
  const scopeParam = (req.query.scope as string) ??
    (role === "admin" ? "all" : role === "ngo" ? "available" : "mine");

  const vegOnly = req.query.veg === "true";
  const statusFilter = req.query.status as string | undefined;
  const lat = req.query.lat ? Number(req.query.lat) : null;
  const lng = req.query.lng ? Number(req.query.lng) : null;

  let postsList: FoodPost[] = [];

  if (scopeParam === "mine") {
    const snap = await posts().where("donorId", "==", uid).get();
    postsList = snap.docs.map((d) => postFromDoc(d.id, d.data()));
  } else if (scopeParam === "available") {
    if (role !== "admin" && !(await isApprovedNgo(uid))) {
      return res.status(403).json({
        error: { code: "NGO_NOT_APPROVED", message: "Your NGO is not verified yet" },
      });
    }
    const snap = await posts().where("status", "==", "available").get();
    postsList = snap.docs.map((d) => postFromDoc(d.id, d.data()));
  } else if (scopeParam === "all") {
    if (role !== "admin") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Admin only" } });
    }
    const snap = await posts().get();
    postsList = snap.docs.map((d) => postFromDoc(d.id, d.data()));
  } else {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Bad scope" } });
  }

  const viewer: Viewer = { uid, role, isApprovedNgo: role === "ngo" && (await isApprovedNgo(uid)) };

  let shaped = await Promise.all(postsList.map((p) => shapePost(p, viewer)));

  if (vegOnly) shaped = shaped.filter((p) => p.isVeg === true);
  if (statusFilter) shaped = shaped.filter((p) => p.status === statusFilter);

  // Urgency first (soonest deadline), distance as tiebreak/primary when asked.
  shaped.sort((a, b) => {
    const da = (a.pickupDeadline as number) - (b.pickupDeadline as number);
    if (lat !== null && lng !== null && req.query.sort === "distance") {
      const distA = distanceKm(lat, lng, a.latitude as number, a.longitude as number);
      const distB = distanceKm(lat, lng, b.latitude as number, b.longitude as number);
      return distA - distB || da;
    }
    return da;
  });
  if (lat !== null && lng !== null) {
    for (const p of shaped) {
      p.distanceKm = Math.round(distanceKm(lat, lng, p.latitude as number, p.longitude as number) * 10) / 10;
    }
  }

  res.json({ posts: shaped.slice(0, 100) });
});

// ── POST /api/posts ───────────────────────────────────────────────────
postsRouter.post("/", ...requireRole("donor"), async (req, res) => {
  const parsed = postSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: "INVALID_INPUT", message: parsed.error.issues[0].message },
    });
  }
  const d = parsed.data;
  const prepared = new Date(d.preparedAt);
  const deadline = new Date(d.pickupDeadline);
  const now = Date.now();

  if (deadline.getTime() <= now) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Pickup deadline must be in the future" } });
  }
  if (deadline.getTime() <= prepared.getTime()) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Deadline must be after prepared time" } });
  }
  if (prepared.getTime() > now + 60 * 60 * 1000) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Prepared time cannot be in the future" } });
  }

  const ref = posts().doc();
  await ref.set({
    donorId: req.uid,
    title: d.title,
    isVeg: d.isVeg,
    servings: d.servings,
    preparedAt: Timestamp.fromDate(prepared),
    pickupDeadline: Timestamp.fromDate(deadline),
    address: d.address,
    latitude: d.latitude,
    longitude: d.longitude,
    photoUrl: null,
    photoPublicId: null,
    safetyDeclared: true,
    status: "available",
    claimedBy: null,
    createdAt: Timestamp.now(),
  });
  await addHistory(ref.id, null, "available", req.uid!);
  emitPostUpdate(ref.id, { status: "available", donorId: req.uid });
  res.status(201).json({ id: ref.id });
});

// ── GET /api/posts/:id ────────────────────────────────────────────────
postsRouter.get("/:id", requireAuth, loadProfile, async (req, res) => {
  const post = await getPost(req.params.id);
  if (!post) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found" } });

  const uid = req.uid!;
  const role = req.profile!.role;
  const isOwner = post.donorId === uid;

  // Who may view at all?
  const mayView =
    role === "admin" ||
    isOwner ||
    (role === "ngo" && (await isApprovedNgo(uid)));
  if (!mayView) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not allowed to view this post" } });
  }

  const expired = await withExpiry(post);
  const viewer: Viewer = {
    uid, role,
    isApprovedNgo: role === "ngo" && (await isApprovedNgo(uid)),
  };
  res.json(await shapePost(expired, viewer));
});

// ── PATCH /api/posts/:id — donor edits own post while still available ──
postsRouter.patch("/:id", ...requireRole("donor"), async (req, res) => {
  const post = await getPost(req.params.id);
  if (!post) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found" } });
  if (post.donorId !== req.uid) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your post" } });
  }
  const expired = await withExpiry(post);
  if (expired.status !== "available") {
    return res.status(409).json({ error: { code: "NOT_EDITABLE", message: "Only available posts can be edited" } });
  }

  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: "INVALID_INPUT", message: parsed.error.issues[0].message },
    });
  }
  const d = parsed.data;
  const prepared = d.preparedAt ? new Date(d.preparedAt) : (expired.preparedAt as Timestamp).toDate();
  const deadline = d.pickupDeadline ? new Date(d.pickupDeadline) : (expired.pickupDeadline as Timestamp).toDate();

  if (deadline.getTime() <= Date.now()) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Pickup deadline must be in the future" } });
  }
  if (deadline.getTime() <= prepared.getTime()) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Deadline must be after prepared time" } });
  }

  const update: Record<string, unknown> = {};
  if (d.title !== undefined) update.title = d.title;
  if (d.isVeg !== undefined) update.isVeg = d.isVeg;
  if (d.servings !== undefined) update.servings = d.servings;
  if (d.address !== undefined) update.address = d.address;
  if (d.latitude !== undefined) update.latitude = d.latitude;
  if (d.longitude !== undefined) update.longitude = d.longitude;
  if (d.preparedAt !== undefined) update.preparedAt = Timestamp.fromDate(prepared);
  if (d.pickupDeadline !== undefined) update.pickupDeadline = Timestamp.fromDate(deadline);

  await posts().doc(post.id).update(update);
  emitPostUpdate(post.id, { status: expired.status });
  res.json({ ok: true });
});

// ── POST /api/posts/:id/photo — donor uploads via backend → Cloudinary ──
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(Object.assign(new Error("Only JPEG, PNG or WebP images are allowed"), { code: "INVALID_FILE_TYPE" }));
    }
  },
});

postsRouter.post("/:id/photo", ...requireRole("donor"), upload.single("photo"), async (req, res) => {
  const post = await getPost(req.params.id);
  if (!post) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found" } });
  if (post.donorId !== req.uid) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your post" } });
  }
  const expired = await withExpiry(post);
  if (["cancelled", "expired", "collected"].includes(expired.status)) {
    return res.status(409).json({ error: { code: "NOT_EDITABLE", message: "Cannot add photo to this post" } });
  }
  if (!req.file) {
    return res.status(400).json({ error: { code: "NO_FILE", message: "Attach a photo file" } });
  }
  try {
    const photo = await uploadPostPhoto(req.file.buffer, req.file.mimetype, post.id);
    // Delete the previous Cloudinary image after a successful new upload.
    if (post.photoPublicId) await deletePostPhoto(post.photoPublicId);
    await posts().doc(post.id).update({ photoUrl: photo.url, photoPublicId: photo.publicId });
    res.json({ photoUrl: photo.url });
  } catch (e) {
    console.error("Photo upload failed:", e);
    res.status(502).json({ error: { code: "UPLOAD_FAILED", message: "Photo upload failed, try again" } });
  }
});

// ── POST /api/posts/:id/cancel ────────────────────────────────────────
// Donor cancels own post. If already claimed, a reason is REQUIRED and the
// active claim is cancelled too (NGO gets notified via socket in Phase 4).
postsRouter.post("/:id/cancel", ...requireRole("donor"), async (req, res) => {
  const post = await getPost(req.params.id);
  if (!post) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found" } });
  if (post.donorId !== req.uid) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your post" } });
  }
  const expired = await withExpiry(post);
  if (["cancelled", "collected", "expired"].includes(expired.status)) {
    return res.status(409).json({ error: { code: "NOT_CANCELLABLE", message: `Cannot cancel a ${expired.status} post` } });
  }

  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
  const wasClaimed = expired.status === "claimed";
  if (wasClaimed && reason.length < 3) {
    return res.status(400).json({
      error: { code: "REASON_REQUIRED", message: "A reason is required to cancel a claimed post" },
    });
  }

  const claim = await activeClaim(post.id);
  const batch = db.batch();
  batch.update(posts().doc(post.id), { status: "cancelled", claimedBy: null });
  await addHistory(post.id, expired.status, "cancelled", req.uid!, reason || undefined);
  if (claim) {
    batch.update(claim.ref, { status: "cancelled" });
  }
  await batch.commit();

  emitPostUpdate(post.id, {
    status: "cancelled",
    reason: reason || null,
    donorId: post.donorId,
    ngoId: claim?.data()?.ngoId ?? null,
  });
  res.json({ ok: true });
});
