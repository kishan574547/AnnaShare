// AnnaShare API server — entry point.
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { config } from "./config.js";
import { adminAuth } from "./firebase.js";
import { meRouter } from "./routes/me.js";
import { ngoRouter } from "./routes/ngo.js";
import { postsRouter } from "./routes/posts.js";
import { claimsRouter } from "./routes/claims.js";
import { adminRouter } from "./routes/admin.js";
import { events } from "./events.js";
import { db } from "./firebase.js";
import multer from "multer";

const app = express();
const httpServer = createServer(app);

app.use(helmet());
app.use(cors({ origin: config.clientOrigins, credentials: true }));
app.use(express.json({ limit: "1mb" }));

// Global API rate limit — generous for normal use, stops abuse.
app.use(
  "/api",
  rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false })
);

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "annashare-api" });
});

app.use("/api/me", meRouter);
app.use("/api/ngo", ngoRouter);
app.use("/api/posts", postsRouter);
app.use("/api", claimsRouter);
app.use("/api", adminRouter);

app.use((_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

// Central error handler — never leak internals to clients.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error & { code?: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // Multer upload problems → client errors, not 500s.
  if (err instanceof multer.MulterError) {
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res.status(status).json({ error: { code: err.code, message: err.message } });
  }
  if (err.code === "INVALID_FILE_TYPE") {
    return res.status(400).json({ error: { code: err.code, message: err.message } });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ error: { code: "INTERNAL", message: "Something went wrong" } });
});

const io = new Server(httpServer, {
  cors: { origin: config.clientOrigins, credentials: true },
});

// Every socket must present a valid Firebase ID token at handshake.
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error("UNAUTHENTICATED"));
    const decoded = await adminAuth.verifyIdToken(token);
    socket.data.uid = decoded.uid;
    next();
  } catch {
    next(new Error("UNAUTHENTICATED"));
  }
});

io.on("connection", async (socket) => {
  const uid = socket.data.uid as string;
  // Every user joins their personal room — post updates are pushed here.
  socket.join(`user:${uid}`);
  // Role room (e.g. role:ngo) for broadcasts like "new post available".
  const profile = await db.collection("profiles").doc(uid).get();
  const role = profile.data()?.role as string | undefined;
  if (role) socket.join(`role:${role}`);
  // Clients may join a post room to watch one post's live status.
  socket.on("join:post", (postId: string) => {
    if (typeof postId === "string" && postId.length < 64) socket.join(`post:${postId}`);
  });
  socket.on("ping", (cb) => cb?.({ pong: true }));
});

// Bridge: route-layer events → targeted socket rooms.
// Recipients: the post room (viewers), the donor, and the claiming NGO.
events.on("post:update", (payload: {
  postId: string;
  donorId?: string | null;
  ngoId?: string | null;
  [k: string]: unknown;
}) => {
  const rooms = [`post:${payload.postId}`];
  if (payload.donorId) rooms.push(`user:${payload.donorId}`);
  if (payload.ngoId) rooms.push(`user:${payload.ngoId}`);
  // "available"/new posts are also interesting to all NGOs.
  if (payload.status === "available") rooms.push("role:ngo");
  io.to(rooms).emit("post:update", payload);
});

// Don't bind a port in tests — supertest uses `app` directly.
if (process.env.NODE_ENV !== "test") {
  httpServer.listen(config.port, () => {
    console.log(`AnnaShare API listening on http://localhost:${config.port}`);
  });
}

export { app, httpServer, io };
