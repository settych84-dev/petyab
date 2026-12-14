import Link from "next/link";
import KindBadge from "./KindBadge";
import { SPECIES_EMOJI, SPECIES_LABELS } from "@/lib/constants";
import { fileUrl } from "@/lib/pb";
import { timeAgo } from "@/lib/format";
import type { Ad } from "@/lib/types";

export default function AdCard({ ad }: { ad: Ad }) {
  const photo = ad.photos?.[0];
  return (
    <Link
      href={`/ads/${ad.id}`}
      className="group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] bg-brand-50">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fileUrl(ad, photo, "400x300")}
            alt={ad.title}
            loading="lazy"
            className={`h-full w-full object-cover ${ad.status === "resolved" ? "grayscale" : ""}`}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-6xl">{SPECIES_EMOJI[ad.species]}</div>
        )}
        <div className="absolute right-2 top-2 flex gap-1">
          <KindBadge kind={ad.kind} resolved={ad.status === "resolved"} />
          {ad.vip && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-amber-950">ویژه</span>}
        </div>
      </div>
      <div className="p-3">
        <h3 className="line-clamp-1 font-bold text-stone-800 group-hover:text-brand-700">{ad.title}</h3>
        <p className="mt-1 text-sm text-stone-500">
          {SPECIES_LABELS[ad.species]}
          {ad.breed ? ` · ${ad.breed}` : ""}
        </p>
        <div className="mt-2 flex items-center justify-between text-xs text-stone-400">
          <span>📍 {ad.city}{ad.area ? `، ${ad.area}` : ""}</span>
          <span>{timeAgo(ad.created)}</span>
        </div>
      </div>
    </Link>
  );
}
