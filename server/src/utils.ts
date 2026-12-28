import { Timestamp } from "firebase-admin/firestore";
import type { DocumentData } from "firebase-admin/firestore";
import type { FoodPost, PostStatus } from "./types.js";

// Haversine distance in km between two lat/lng points.
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// A post whose deadline passed is expired even if no job ran yet.
// Only 'available'/'claimed' can expire; terminal states stay as they are.
export function isExpired(post: { status: PostStatus; pickupDeadline: unknown }): boolean {
  return (
    (post.status === "available" || post.status === "claimed") &&
    toMillis(post.pickupDeadline as Timestamp | Date) < Date.now()
  );
}

export function effectiveStatus(post: {
  status: PostStatus;
  pickupDeadline: unknown;
}): PostStatus {
  return isExpired(post) ? "expired" : post.status;
}

export function toMillis(ts: Timestamp | Date | undefined | null): number {
  if (!ts) return 0;
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts instanceof Date) return ts.getTime();
  return 0;
}

// Firestore doc → typed object.
export function postFromDoc(id: string, data: DocumentData): FoodPost {
  return { id, ...(data as Omit<FoodPost, "id">) };
}
