import Link from "next/link";
import { Suspense } from "react";
import Banner from "@/components/Banner";
import AdGrid, { AdGridSkeleton } from "@/components/AdGrid";
import SearchBar from "@/components/SearchBar";
import { getLatestAds } from "@/lib/ads";
import { SPECIES_IMAGE, SPECIES_LABELS } from "@/lib/constants";
import type { Species } from "@/lib/types";

export default function Home() {
  return (
    <>
      <section className="bg-gradient-to-b from-brand-100 to-transparent">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-12 text-center sm:pt-16">
          <h1 className="text-3xl font-black leading-tight text-stone-900 sm:text-5xl">
            حیوان خانگی‌ات گم شده؟
            <br />
            <span className="text-brand-600">با هم پیداش می‌کنیم.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-stone-600">
            آگهی حیوان گمشده یا پیداشده‌ات را رایگان ثبت کن تا مردم شهرت ببینند.
          </p>
          <div className="mx-auto mt-8 max-w-3xl">
            <SearchBar />
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {(Object.keys(SPECIES_LABELS) as Species[]).map((s) => (
              <Link
                key={s}
                href={`/ads?species=${s}`}
                className="flex items-center gap-2 rounded-full border border-brand-200 bg-white py-1 pl-4 pr-1 text-sm hover:border-brand-400"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={SPECIES_IMAGE[s]} alt="" className="h-7 w-7" />
                {SPECIES_LABELS[s]}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <Banner placement="home" className="mb-8" />
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-black">آخرین آگهی‌ها</h2>
          <Link href="/ads" className="text-sm font-bold text-brand-600 hover:underline">همه آگهی‌ها ←</Link>
        </div>
        <Suspense fallback={<AdGridSkeleton />}>
          <LatestAds />
        </Suspense>
      </section>

      <section className="mx-auto mt-14 grid max-w-6xl gap-4 px-4 sm:grid-cols-3">
        {[
          ["/pets/lost.svg", "آگهی بگذار", "عکس، محل و زمان گم شدن یا پیدا شدن حیوان را ثبت کن."],
          ["/pets/logo.svg", "دیده شو", "آگهی بعد از بررسی منتشر می‌شود و مردم همان محله می‌بینند."],
          ["/pets/found.svg", "برگردون خونه", "وقتی به خانه برگشت، آگهی را «به خانه برگشت» کن تا بقیه هم امیدوار شوند."],
        ].map(([icon, title, text]) => (
          <div key={title} className="rounded-2xl border border-stone-200 bg-white p-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={icon} alt="" className="h-14 w-14" />
            <h3 className="mt-2 font-bold">{title}</h3>
            <p className="mt-1 text-sm text-stone-500">{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}

async function LatestAds() {
  const ads = await getLatestAds(8);
  return <AdGrid ads={ads} />;
}
