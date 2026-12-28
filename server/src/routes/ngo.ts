// NGO verification — an NGO submits org details once; admin approves later.
// Doc id = user uid, so one verification per NGO and resubmission after a
// rejection re-opens the SAME doc (no duplicates possible).
import { Router } from "express";
import { z } from "zod";
import { db } from "../firebase.js";
import { requireRole } from "../middleware/auth.js";

export const ngoRouter = Router();

const submitSchema = z.object({
  organisation: z.string().trim().min(2).max(200),
  contactPerson: z.string().trim().max(100).optional(),
  address: z.string().trim().max(300).optional(),
  registrationDetails: z.string().trim().max(500).optional(),
});

ngoRouter.post("/verification", ...requireRole("ngo"), async (req, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: parsed.error.issues[0].message } });
  }
  const ref = db.collection("ngo_verifications").doc(req.uid!);
  const existing = await ref.get();
  if (existing.exists && existing.data()?.status === "pending") {
    return res.status(409).json({ error: { code: "ALREADY_PENDING", message: "Verification already pending review" } });
  }
  await ref.set(
    {
      userId: req.uid,
      ...parsed.data,
      status: "pending",
      reason: null,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: new Date(),
    },
    { merge: true }
  );
  res.status(201).json({ status: "pending" });
});

ngoRouter.get("/verification", ...requireRole("ngo"), async (req, res) => {
  const snap = await db.collection("ngo_verifications").doc(req.uid!).get();
  if (!snap.exists) return res.json({ status: "none" });
  const d = snap.data()!;
  res.json({
    status: d.status,
    reason: d.reason ?? null,
    organisation: d.organisation,
    reviewedAt: d.reviewedAt ?? null,
  });
});
