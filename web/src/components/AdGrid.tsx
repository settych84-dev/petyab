import AdCard from "./AdCard";
import type { Ad } from "@/lib/types";

export default function AdGrid({ ads }: { ads: Ad[] }) {
  if (!ads.length) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-stone-500">
        آگهی‌ای پیدا نشد.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
      {ads.map((ad) => (
        <AdCard key={ad.id} ad={ad} />
      ))}
    </div>
  );
}

export function AdGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-stone-100" />
      ))}
    </div>
  );
}
