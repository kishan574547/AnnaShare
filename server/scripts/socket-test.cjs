// Quick socket test: connect as donor, watch post B, then trigger a release.
const { io } = require("socket.io-client");
const fs = require("fs");

const token = fs.readFileSync("C:/Users/nelab/AppData/Local/Temp/donor.tok", "utf8").trim();
const postId = process.argv[2];

const socket = io("http://localhost:4000", { auth: { token }, transports: ["websocket"] });
socket.on("connect", () => {
  console.log("connected:", socket.id);
  socket.emit("join:post", postId);
});
socket.on("post:update", (p) => {
  console.log("EVENT post:update:", JSON.stringify(p));
  process.exit(0);
});
socket.on("connect_error", (e) => {
  console.log("connect_error:", e.message);
  process.exit(1);
});
setTimeout(() => { console.log("TIMEOUT — no event"); process.exit(2); }, 15000);
