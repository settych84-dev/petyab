"use client";

import { useEffect, useState } from "react";
import { fileUrl, PB_URL } from "@/lib/pb";
import { browserPb } from "@/lib/pb-client";

type BannerRec = { id: string; collectionId: string; image: string; title: string };
export type Placement = "home" | "list" | "ad";

/** جای تبلیغ؛ اگر تبلیغ فعالی برای این جا نباشد، چیزی نمایش داده نمی‌شود */
export default function Banner({ placement, className = "" }: { placement: Placement; className?: string }) {
  const [banner, setBanner] = useState<BannerRec | null>(null);

  useEffect(() => {
    const pb = browserPb();
    pb.collection("banners")
      .getList<BannerRec>(1, 20, {
        filter: pb.filter("placement ~ {:p} && active = true", { p: placement }),
        fields: "id,collectionId,image,title",
        requestKey: null,
      })
      .then((r) => {
        if (r.items.length) setBanner(r.items[Math.floor(Math.random() * r.items.length)]);
      })
      .catch(() => {});
  }, [placement]);

  if (!banner) return null;
  return (
    <div className={`mx-auto max-w-2xl ${className}`}>
      <a
        href={`${PB_URL}/api/banners/${banner.id}/click`}
        target="_blank"
        rel="sponsored noopener"
        className="relative block overflow-hidden rounded-xl border border-stone-200 bg-white"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fileUrl(banner, banner.image)} alt={banner.title} className="aspect-[6/1] w-full object-cover" />
        <span className="absolute left-2 top-2 rounded bg-black/40 px-1 text-[9px] text-white">تبلیغ</span>
      </a>
    </div>
  );
}
