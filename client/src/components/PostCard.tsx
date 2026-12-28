import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Leaf, Drumstick, Users, MapPin, UtensilsCrossed } from "lucide-react";
import type { PostDto } from "../types-shared";
import { fmtDateTime } from "../lib/format";
import CountdownRing from "./CountdownRing";

const statusStyle: Record<string, string> = {
  available: "bg-fresh/10 text-fresh",
  claimed: "bg-turmeric/15 text-amber-700",
  collected: "bg-ink/5 text-ink-soft",
  cancelled: "bg-chilli/10 text-chilli",
  expired: "bg-turmeric/15 text-amber-700",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
        statusStyle[status] ?? "bg-ink/5 text-ink-soft"
      }`}
    >
      {status}
    </span>
  );
}

export function VegBadge({ isVeg }: { isVeg: boolean }) {
  return isVeg ? (
    <span className="inline-flex items-center gap-1 rounded-md bg-fresh/10 px-2 py-0.5 text-[11px] font-semibold text-fresh">
      <Leaf className="h-3 w-3" /> Veg
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-md bg-chilli/10 px-2 py-0.5 text-[11px] font-semibold text-chilli">
      <Drumstick className="h-3 w-3" /> Non-veg
    </span>
  );
}

export default function PostCard({ post, linkTo }: { post: PostDto; linkTo: string }) {
  const live = post.status === "available" || post.status === "claimed";
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
    >
      <Link
        to={linkTo}
        className="flex items-center gap-3 rounded-2xl border border-leaf/10 bg-white p-3 shadow-sm transition hover:border-fresh/40 hover:shadow-md sm:gap-4 sm:p-4"
      >
        {post.photoUrl ? (
          <img
            src={post.photoUrl}
            alt={post.title}
            className="h-16 w-16 shrink-0 rounded-xl object-cover sm:h-20 sm:w-20"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-fresh/10 text-fresh sm:h-20 sm:w-20">
            <UtensilsCrossed className="h-7 w-7" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <VegBadge isVeg={post.isVeg} />
            <StatusBadge status={post.status} />
          </div>
          <h3 className="mt-1 truncate font-display text-base font-bold">{post.title}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {post.servings} servings
            </span>
            {post.distanceKm !== undefined && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {post.distanceKm} km
              </span>
            )}
          </p>
          {live && (
            <p className="mt-0.5 text-xs text-ink-soft">
              Pickup by {fmtDateTime(post.pickupDeadline)}
            </p>
          )}
        </div>

        {live && (
          <CountdownRing deadline={post.pickupDeadline} windowStart={post.preparedAt} />
        )}
      </Link>
    </motion.div>
  );
}
