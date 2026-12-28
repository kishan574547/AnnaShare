import { uploadPostPhoto } from "../src/cloudinary.js";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);
try {
  const r = await uploadPostPhoto(png, "image/png", "smoketest");
  console.log("UPLOAD OK", r.url);
} catch (e) {
  console.log("ERR", e);
}
process.exit(0);
