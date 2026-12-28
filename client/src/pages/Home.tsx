import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

interface Impact {
  servingsCollected: number;
  postsCompleted: number;
}

export default function Home() {
  const { status } = useAuth();
  const [impact, setImpact] = useState<Impact | null>(null);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/impact`)
      .then((r) => r.json())
      .then(setImpact)
      .catch(() => {});
  }, []);
  return (
    <div className="space-y-10 py-6">
      <section className="text-center">
        <h1 className="text-3xl font-bold sm:text-4xl">
          Surplus food, shared before it spoils.
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-stone-600">
          Hostels, function halls and restaurants post safe leftover food.
          Verified NGOs nearby claim it and collect it in time.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to={status === "ready" ? "/app" : "/signup?role=donor"}
            className="rounded-lg bg-green-600 px-5 py-2.5 font-medium text-white hover:bg-green-700"
          >
            Donate food
          </Link>
          <Link
            to={status === "ready" ? "/app" : "/signup?role=ngo"}
            className="rounded-lg border border-green-700 px-5 py-2.5 font-medium text-green-700 hover:bg-green-50"
          >
            Join as NGO
          </Link>
        </div>
      </section>

      {impact && (
        <section className="rounded-xl border border-green-200 bg-green-50 p-6 text-center">
          <div className="text-3xl font-bold text-green-700">
            {impact.servingsCollected.toLocaleString()}
          </div>
          <div className="text-sm text-stone-600">servings collected so far</div>
          <div className="mt-2 text-sm text-stone-500">
            across {impact.postsCompleted} completed {impact.postsCompleted === 1 ? "post" : "posts"}
          </div>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["1", "A donor posts food", "Title, servings, deadline, pickup pin and a safety declaration."],
          ["2", "An NGO claims it", "Verified NGOs see nearby posts and claim the one they can reach in time."],
          ["3", "Pickup with a code", "The NGO shows a code; the donor confirms. Food feeds people, not landfills."],
        ].map(([n, title, body]) => (
          <div key={n} className="rounded-xl border border-stone-200 bg-white p-5">
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-green-100 font-bold text-green-700">
              {n}
            </div>
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-stone-600">{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
