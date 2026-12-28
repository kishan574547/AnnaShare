// Split-screen shell for public auth pages: forest panel + 3D bowl on the
// left, glass form card on the right. Stacks on phones.
import type { ReactNode } from "react";
import FoodPhoto, { FOOD_PHOTOS } from "./FoodPhoto";

export default function AuthSplit({
  heading,
  subheading,
  children,
}: {
  heading: string;
  subheading: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:min-h-[calc(100vh-9rem)] lg:grid-cols-2 lg:gap-8">
      {/* Left: forest panel with the 3D bowl */}
      <div className="forest-gradient leaf-pattern relative hidden overflow-hidden rounded-[2rem] p-8 lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-turmeric">AnnaShare</p>
          <h2 className="mt-2 font-display text-2xl font-extrabold leading-snug text-cream">
            Good food deserves<br />a second chance.
          </h2>
        </div>
        <div className="mx-auto w-full max-w-xs py-4">
          <FoodPhoto
            src={FOOD_PHOTOS.packing}
            alt="Volunteers packing food donations into boxes"
            className="h-52 w-full"
          />
        </div>
        <p className="text-xs text-emerald-100/60">
          Surplus food, shared before it spoils — for donors and verified NGOs.
        </p>
      </div>

      {/* Right: glass form card */}
      <div className="flex items-center justify-center lg:justify-end">
        <div className="w-full max-w-md rounded-[2rem] border border-leaf/10 bg-white/80 p-7 shadow-xl shadow-leaf/5 backdrop-blur sm:p-9">
          <h1 className="font-display text-2xl font-extrabold text-ink">{heading}</h1>
          <p className="mt-1 text-sm text-ink-soft">{subheading}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
