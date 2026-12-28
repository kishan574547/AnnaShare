// Socket.IO client — connects with the Firebase ID token (verified again
// server-side at handshake). One shared connection per browser tab.
import { io, type Socket } from "socket.io-client";
import { auth, apiBase } from "./firebase";

let socket: Socket | null = null;

export async function getSocket(): Promise<Socket> {
  if (socket?.connected) return socket;
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in");
  const token = await user.getIdToken();
  socket = io(apiBase, {
    auth: { token },
    transports: ["websocket", "polling"],
  });
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
