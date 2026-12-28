// Auth middleware — verifies the Firebase ID token on EVERY request.
// The token proves *who* the user is; role/ownership checks happen per-route.
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { adminAuth, db } from "../firebase.js";
import type { Profile, Role } from "../types.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      uid?: string;
      profile?: Profile;
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Missing token" } });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(header.slice(7));
    req.uid = decoded.uid;
    next();
  } catch {
    return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Invalid or expired token" } });
  }
}

// Loads the caller's profile doc into req.profile. 404 if none exists yet
// (e.g. a Google user who hasn't picked a role).
export async function loadProfile(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.uid) return res.status(401).end();
  const snap = await db.collection("profiles").doc(req.uid).get();
  if (!snap.exists) {
    return res.status(404).json({ error: { code: "NO_PROFILE", message: "Profile not set up yet" } });
  }
  req.profile = { uid: req.uid, ...(snap.data() as Omit<Profile, "uid">) };
  next();
}

// requireAuth + loadProfile + role check in one guard.
export function requireRole(...roles: Role[]): RequestHandler[] {
  return [
    requireAuth,
    loadProfile,
    (req: Request, res: Response, next: NextFunction) => {
      if (!req.profile || !roles.includes(req.profile.role)) {
        return res
          .status(403)
          .json({ error: { code: "FORBIDDEN", message: "Your role cannot do this" } });
      }
      next();
    },
  ];
}
