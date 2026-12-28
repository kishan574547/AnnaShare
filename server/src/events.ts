// Tiny internal event bus — routes emit domain events here; index.ts
// forwards them to Socket.IO rooms (wired in Phase 4). Keeps routes
// decoupled from the socket server (no circular imports).
import { EventEmitter } from "node:events";

export const events = new EventEmitter();
events.setMaxListeners(50);

export function emitPostUpdate(postId: string, payload: Record<string, unknown>) {
  events.emit("post:update", { postId, ...payload });
}
