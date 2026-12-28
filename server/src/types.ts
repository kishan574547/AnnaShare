// Shared types — kept in one place so client and server agree on shapes.

export type Role = "donor" | "ngo" | "admin";
export type PostStatus =
  | "available"
  | "claimed"
  | "collected"
  | "cancelled"
  | "expired";
export type ClaimStatus = "active" | "collected" | "cancelled" | "rejected";
export type VerificationStatus = "pending" | "approved" | "rejected";

export interface Profile {
  uid: string;
  role: Role;
  name?: string;
  phone?: string;
  address?: string;
  createdAt?: unknown; // Firestore Timestamp
}

export interface FoodPost {
  id: string;
  donorId: string;
  title: string;
  isVeg: boolean;
  servings: number;
  preparedAt: unknown;
  pickupDeadline: unknown;
  address: string;
  latitude: number;
  longitude: number;
  photoUrl?: string;
  photoPublicId?: string;
  safetyDeclared: boolean;
  status: PostStatus;
  claimedBy?: string;
  createdAt?: unknown;
}

// What an authenticated request carries after the auth middleware.
export interface AuthedRequest {
  uid: string;
  email?: string;
}
