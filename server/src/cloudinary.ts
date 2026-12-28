import { v2 as cloudinary } from "cloudinary";
import { config } from "./config.js";

cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
  secure: true,
});

export interface UploadedPhoto {
  url: string;
  publicId: string;
}

// Uploads raw image bytes to Cloudinary under a per-post folder.
// Returns the public delivery URL + public_id (needed to delete/replace later).
export async function uploadPostPhoto(
  buffer: Buffer,
  mimeType: string,
  postId: string
): Promise<UploadedPhoto> {
  const dataUri = `data:${mimeType};base64,${buffer.toString("base64")}`;
  const result = await cloudinary.uploader.upload(dataUri, {
    folder: `annashare/posts/${postId}`,
    resource_type: "image",
    // One photo per post — re-uploading replaces the previous one.
    public_id: "photo",
    overwrite: true,
    invalidate: true,
  });
  return { url: result.secure_url as string, publicId: result.public_id as string };
}

export async function deletePostPhoto(publicId: string): Promise<void> {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (e) {
    // Best-effort cleanup — never fail the request because of this.
    console.warn("Cloudinary delete failed:", e);
  }
}
