import { Link } from "react-router-dom";
import type { PostDto } from "../types-shared";
import { countdown, fmtDateTime } from "../lib/format";

const statusStyle: Record<string, string> = {
  available: "bg-green-100 text-green-800",
  claimed: "bg-blue-100 text-blue-800",
  collected: "bg-stone-200 text-stone-700",
  cancelled: "bg-red-100 text-red-800",
  expired: "bg-orange-100 text-orange-800",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusStyle[status] ?? "bg-stone-100"}`}>
      {status}
    </span>
  );
}

export default function PostCard({ post, linkTo }: { post: PostDto; linkTo: string }) {
  const urgent = post.status === "available" && post.pickupDeadline - Date.now() < 2 * 3_600_000;
  return (
    <Link
      to={linkTo}
      className="flex gap-3 rounded-xl border border-stone-200 bg-white p-4 transition hover:border-green-400 hover:shadow-sm"
    >
      {post.photoUrl ? (
        <img src={post.photoUrl} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-green-50 text-2xl">
          🍲
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate font-semibold">{post.title}</h3>
          <StatusBadge status={post.status} />
        </div>
        <p className="mt-0.5 text-sm text-stone-600">
          {post.isVeg ? "🥬 Veg" : "🍗 Non-veg"} · {post.servings} servings
          {post.distanceKm !== undefined && ` · ${post.distanceKm} km away`}
        </p>
        <p className={`mt-0.5 text-sm font-medium ${urgent ? "text-orange-600" : "text-stone-500"}`}>
          Pickup by {fmtDateTime(post.pickupDeadline)} · {countdown(post.pickupDeadline)}
        </p>
      </div>
    </Link>
  );
}
