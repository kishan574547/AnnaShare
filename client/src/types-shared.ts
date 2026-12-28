// Client-side mirror of server types — keep in sync manually.
export type Role = "donor" | "ngo" | "admin";
export type PostStatus =
  | "available"
  | "claimed"
  | "collected"
  | "cancelled"
  | "expired";

// Shape returned by GET /api/posts and GET /api/posts/:id.
// Private fields (address, donorPhone, claim.pickupCode) only appear
// for viewers allowed to see them.
export interface PostDto {
  id: string;
  title: string;
  isVeg: boolean;
  servings: number;
  preparedAt: number; // epoch ms
  pickupDeadline: number;
  createdAt: number;
  latitude: number;
  longitude: number;
  photoUrl: string | null;
  status: PostStatus;
  address?: string;
  donorPhone?: string | null;
  donorName?: string | null;
  distanceKm?: number;
  claim?: {
    id: string;
    ngoName: string | null;
    status: string;
    claimedAt: number;
    pickupCode?: string;
  };
}
