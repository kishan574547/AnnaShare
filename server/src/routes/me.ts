// /me — the signed-in user's own profile.
// GET  → current profile (404 NO_PROFILE if role not chosen yet)
// POST → create profile at sign-up; role is validated to donor|ngo ONLY,
//        so nobody can ever self-assign 'admin' through the API.
// PATCH → update name/phone/address. Role is intentionally NOT patchable.
import { Router } from "express";
import { z } from "zod";
import type { DocumentData } from "firebase-admin/firestore";
import { db } from "../firebase.js";
import { requireAuth, loadProfile } from "../middleware/auth.js";

export const meRouter = Router();

const createSchema = z.object({
  role: z.enum(["donor", "ngo"]), // 'admin' is impossible here by design
  name: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
});

const patchSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
});

function publicProfile(uid: string, data: DocumentData) {
  return { uid, role: data.role, name: data.name, phone: data.phone, address: data.address };
}

meRouter.get("/", requireAuth, loadProfile, (req, res) => {
  res.json(publicProfile(req.uid!, req.profile as unknown as DocumentData));
});

meRouter.post("/", requireAuth, async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: parsed.error.issues[0].message } });
  }
  const ref = db.collection("profiles").doc(req.uid!);
  const existing = await ref.get();
  if (existing.exists) {
    return res.status(409).json({ error: { code: "PROFILE_EXISTS", message: "Profile already exists — use PATCH /me" } });
  }
  await ref.set({
    role: parsed.data.role,
    name: parsed.data.name ?? null,
    phone: parsed.data.phone ?? null,
    address: parsed.data.address ?? null,
    createdAt: new Date(),
  });
  res.status(201).json(publicProfile(req.uid!, parsed.data));
});

meRouter.patch("/", requireAuth, loadProfile, async (req, res) => {
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: parsed.error.issues[0].message } });
  }
  // Strip undefined so we don't overwrite fields with nulls.
  const updates = Object.fromEntries(
    Object.entries(parsed.data).filter(([, v]) => v !== undefined)
  );
  await db.collection("profiles").doc(req.uid!).update(updates);
  const snap = await db.collection("profiles").doc(req.uid!).get();
  res.json(publicProfile(req.uid!, snap.data()!));
});
