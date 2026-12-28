// Integration tests — run against the Firebase Emulator:
//   npx firebase emulators:exec --only firestore --project demo-annashare "npx vitest run"
//
// Auth is faked by tests/setup.ts: "Bearer test-<uid>" verifies as <uid>.
import { describe, it, expect, beforeAll, vi } from "vitest";
import request from "supertest";
import { Timestamp } from "firebase-admin/firestore";

// Fake Firebase: Auth tokens "test-<uid>" verify as <uid>; Firestore is
// the real Emulator instance (FIRESTORE_EMULATOR_HOST is set by
// `firebase emulators:exec`).
vi.mock("../src/firebase.js", async () => {
  const { initializeApp, getApps } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  if (getApps().length === 0) {
    initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID ?? "demo-annashare" });
  }
  return {
    db: getFirestore(),
    adminAuth: {
      verifyIdToken: async (token: string) => {
        const m = /^test-(.+)$/.exec(token);
        if (!m) throw new Error("Invalid test token");
        return { uid: m[1], email: `${m[1]}@test.dev` };
      },
    },
  };
});

// Imports AFTER the mock so the mocked firebase.js is what they receive.
const { app } = await import("../src/index.js");
const { db } = await import("../src/firebase.js");

const api = () => request(app);
const auth = (uid: string) => ({ Authorization: `Bearer test-${uid}` });

const DONOR = "u-donor";
const NGO1 = "u-ngo1";
const NGO2 = "u-ngo2";
const NGO_PENDING = "u-ngopending";
const ADMIN = "u-admin";

let postId = "";
let claimCode = "";

async function seedProfile(uid: string, role: string) {
  await db.collection("profiles").doc(uid).set({
    role, name: `User ${uid}`, phone: "9000000000", address: "Test Addr",
    createdAt: Timestamp.now(),
  });
}

async function approveNgo(uid: string) {
  await db.collection("ngo_verifications").doc(uid).set({
    userId: uid, organisation: "Test Org", status: "approved",
    createdAt: Timestamp.now(),
  });
}

async function seedPost(overrides: Record<string, unknown> = {}) {
  const ref = db.collection("food_posts").doc();
  await ref.set({
    donorId: DONOR, title: "Test food", isVeg: true, servings: 10,
    preparedAt: Timestamp.fromDate(new Date(Date.now() - 3600e3)),
    pickupDeadline: Timestamp.fromDate(new Date(Date.now() + 4 * 3600e3)),
    address: "Hostel A, Pune", latitude: 18.5, longitude: 73.8,
    photoUrl: null, photoPublicId: null, safetyDeclared: true,
    status: "available", claimedBy: null, createdAt: Timestamp.now(),
    ...overrides,
  });
  return ref.id;
}

beforeAll(async () => {
  // Clean slate + seed users.
  for (const c of ["profiles", "ngo_verifications", "food_posts", "claims", "status_history", "pickup_attempts"]) {
    const snap = await db.collection(c).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
  await seedProfile(DONOR, "donor");
  await seedProfile(NGO1, "ngo");
  await seedProfile(NGO2, "ngo");
  await seedProfile(NGO_PENDING, "ngo");
  await seedProfile(ADMIN, "admin");
  await approveNgo(NGO1);
  await approveNgo(NGO2);
  // NGO_PENDING intentionally has NO verification → unapproved.
});

describe("auth", () => {
  it("rejects requests without a token", async () => {
    const res = await api().get("/api/me");
    expect(res.status).toBe(401);
  });

  it("rejects a garbage token", async () => {
    const res = await api().get("/api/me").set("Authorization", "Bearer garbage");
    expect(res.status).toBe(401);
  });

  it("never lets a user self-assign admin", async () => {
    const res = await api().post("/api/me").set(auth(DONOR)).send({ role: "admin" });
    expect(res.status).toBe(400); // zod: role must be donor|ngo
  });
});

describe("posts", () => {
  it("donor creates a post", async () => {
    const res = await api().post("/api/posts").set(auth(DONOR)).send({
      title: "Biryani 50 plates", isVeg: false, servings: 50,
      preparedAt: new Date(Date.now() - 3600e3).toISOString(),
      pickupDeadline: new Date(Date.now() + 4 * 3600e3).toISOString(),
      address: "Hostel A, Pune", latitude: 18.52, longitude: 73.85,
      safetyDeclared: true,
    });
    expect(res.status).toBe(201);
    postId = res.body.id;
    expect(postId).toBeTruthy();
  });

  it("rejects post without safety declaration", async () => {
    const res = await api().post("/api/posts").set(auth(DONOR)).send({
      title: "No declaration", isVeg: true, servings: 5,
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600e3).toISOString(),
      address: "Somewhere", latitude: 1, longitude: 1,
      safetyDeclared: false,
    });
    expect(res.status).toBe(400);
  });

  it("hides exact address from unclaimed NGO viewers", async () => {
    const res = await api().get(`/api/posts/${postId}`).set(auth(NGO1));
    expect(res.status).toBe(200);
    expect(res.body.address).toBeUndefined();
    expect(res.body.donorPhone).toBeUndefined();
    expect(res.body.status).toBe("available");
  });
});

describe("claims — the critical concurrency guarantee", () => {
  it("first approved NGO claims successfully", async () => {
    const res = await api().post(`/api/posts/${postId}/claim`).set(auth(NGO1));
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("claimed");
  });

  it("second NGO gets ALREADY_CLAIMED", async () => {
    const res = await api().post(`/api/posts/${postId}/claim`).set(auth(NGO2));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("ALREADY_CLAIMED");
  });

  it("two SIMULTANEOUS claims on a fresh post — exactly one wins", async () => {
    const pid = await seedPost({ title: "Race test" });
    const [r1, r2] = await Promise.all([
      api().post(`/api/posts/${pid}/claim`).set(auth(NGO1)),
      api().post(`/api/posts/${pid}/claim`).set(auth(NGO2)),
    ]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);
    // Only one active claim exists in the DB.
    const claimsSnap = await db.collection("claims")
      .where("postId", "==", pid).where("status", "==", "active").get();
    expect(claimsSnap.size).toBe(1);
  });

  it("unapproved NGO cannot claim", async () => {
    const pid = await seedPost({ title: "Pending ngo test" });
    const res = await api().post(`/api/posts/${pid}/claim`).set(auth(NGO_PENDING));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("NGO_NOT_APPROVED");
  });

  it("expired post cannot be claimed", async () => {
    const pid = await seedPost({
      title: "Expired",
      pickupDeadline: Timestamp.fromDate(new Date(Date.now() - 1000)),
    });
    const res = await api().post(`/api/posts/${pid}/claim`).set(auth(NGO1));
    expect(res.status).toBe(410);
    expect(res.body.error.code).toBe("DEADLINE_PASSED");
  });

  it("donor cannot claim; NGO cannot create posts", async () => {
    const pid = await seedPost({ title: "Role check" });
    const donorClaim = await api().post(`/api/posts/${pid}/claim`).set(auth(DONOR));
    expect(donorClaim.status).toBe(403);
    const ngoPost = await api().post("/api/posts").set(auth(NGO1)).send({
      title: "x", isVeg: true, servings: 1,
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600e3).toISOString(),
      address: "Addr here", latitude: 1, longitude: 1, safetyDeclared: true,
    });
    expect(ngoPost.status).toBe(403);
  });
});

describe("pickup code verification", () => {
  it("wrong codes count down then block for 15 minutes", async () => {
    const pid = await seedPost({ title: "Code test" });
    await api().post(`/api/posts/${pid}/claim`).set(auth(NGO1));
    const claim = await db.collection("claims")
      .where("postId", "==", pid).where("status", "==", "active").get();
    claimCode = claim.docs[0].data().pickupCode;

    for (let i = 0; i < 5; i++) {
      const res = await api().post(`/api/posts/${pid}/verify-code`)
        .set(auth(DONOR)).send({ code: "0000" });
      expect(res.status).toBe(400);
    }
    // Even the CORRECT code is now blocked.
    const blocked = await api().post(`/api/posts/${pid}/verify-code`)
      .set(auth(DONOR)).send({ code: claimCode });
    expect(blocked.status).toBe(429);
  });

  it("correct code marks post collected", async () => {
    // Fresh post + claim to avoid the blocked counter above.
    const pid = await seedPost({ title: "Collect test" });
    await api().post(`/api/posts/${pid}/claim`).set(auth(NGO2));
    const claim = await db.collection("claims")
      .where("postId", "==", pid).where("status", "==", "active").get();
    const code = claim.docs[0].data().pickupCode;

    const res = await api().post(`/api/posts/${pid}/verify-code`)
      .set(auth(DONOR)).send({ code });
    expect(res.status).toBe(200);
    const post = await db.collection("food_posts").doc(pid).get();
    expect(post.data()?.status).toBe("collected");
  });

  it("non-donor cannot verify the code", async () => {
    const pid = await seedPost({ title: "Code auth" });
    await api().post(`/api/posts/${pid}/claim`).set(auth(NGO1));
    const res = await api().post(`/api/posts/${pid}/verify-code`)
      .set(auth(NGO1)).send({ code: "1234" });
    expect(res.status).toBe(403);
  });
});

describe("privacy", () => {
  it("claiming NGO sees address + phone + pickup code", async () => {
    const res = await api().get(`/api/posts/${postId}`).set(auth(NGO1));
    expect(res.status).toBe(200);
    expect(res.body.address).toBe("Hostel A, Pune");
    expect(res.body.donorPhone).toBe("9000000000");
    expect(res.body.claim?.pickupCode).toBeTruthy();
  });

  it("donor sees own private fields", async () => {
    const res = await api().get(`/api/posts/${postId}`).set(auth(DONOR));
    expect(res.body.address).toBe("Hostel A, Pune");
  });
});

describe("admin", () => {
  it("non-admin cannot list NGOs", async () => {
    const res = await api().get("/api/admin/ngos").set(auth(DONOR));
    expect(res.status).toBe(403);
  });

  it("admin can approve a pending NGO", async () => {
    await db.collection("ngo_verifications").doc(NGO_PENDING).set({
      userId: NGO_PENDING, organisation: "Pending Org", status: "pending",
      createdAt: Timestamp.now(),
    });
    const res = await api().patch(`/api/admin/ngos/${NGO_PENDING}`)
      .set(auth(ADMIN)).send({ status: "approved" });
    expect(res.status).toBe(200);
    const v = await db.collection("ngo_verifications").doc(NGO_PENDING).get();
    expect(v.data()?.status).toBe("approved");
  });

  it("impact endpoint returns real aggregates", async () => {
    const res = await api().get("/api/impact"); // public
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("servingsCollected");
    expect(res.body).toHaveProperty("postsCompleted");
  });
});
