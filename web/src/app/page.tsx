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
      {/* بخش خوش‌آمد: از همان نگاه اول معلوم است سایت درباره‌ی حیوانات گمشده است */}
      <section className="relative overflow-hidden bg-brand-700 text-white md:bg-[linear-gradient(180deg,#06b69f_0%,#06a08e_55%,#76c6c0_100%)]">
        {/* موبایل: عکس حیوانات بالای متن */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-pets-mobile.webp"
          alt="سگ، گربه، طوطی و خرگوش"
          className="block aspect-[800/708] w-full object-cover md:hidden"
        />
        {/* کامپیوتر: عکس پس‌زمینه‌ی کامل؛ حیوانات سمت چپ، متن سمت راست */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-pets.webp"
          alt=""
          className="absolute inset-y-0 left-0 hidden h-full w-auto max-w-none [mask-image:linear-gradient(to_right,black_65%,transparent)] md:block"
        />
        <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-l from-brand-700/90 via-brand-700/40 to-transparent md:block" />
        <div className="relative mx-auto flex max-w-6xl px-4 pb-14 pt-6 md:min-h-[520px] md:items-center md:py-16">
          <div className="w-full text-center md:max-w-lg md:text-right">
            <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
              🐾 سامانه‌ی رایگان آگهی حیوانات گمشده و پیداشده
            </span>
            <h1 className="mt-4 text-3xl font-black leading-tight drop-shadow sm:text-5xl">
              حیوان خانگی‌ات گم شده؟
              <br />
              <span className="text-brand-100">با هم پیداش می‌کنیم.</span>
            </h1>
            <p className="mt-4 text-white/90 drop-shadow">
              سگ، گربه، پرنده یا هر حیوان دیگه‌ای که گم کردی یا پیدا کردی، رایگان آگهی کن تا مردم شهرت ببینن.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link href="/new" className="rounded-xl bg-white px-5 py-3 font-black text-brand-700 shadow-lg hover:bg-brand-50">
                ثبت آگهی رایگان
              </Link>
              <Link href="/ads?kind=lost" className="rounded-xl border-2 border-white/80 bg-white/10 px-5 py-3 font-bold backdrop-blur hover:bg-white/20">
                دیدن حیوانات گمشده
              </Link>
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start">
              {(Object.keys(SPECIES_LABELS) as Species[]).map((s) => (
                <Link
                  key={s}
                  href={`/ads?species=${s}`}
                  className="flex items-center gap-1.5 rounded-full bg-white/90 py-1 pl-3 pr-1 text-sm font-bold text-stone-700 hover:bg-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={SPECIES_IMAGE[s]} alt="" className="h-6 w-6 rounded-full object-cover" />
                  {SPECIES_LABELS[s]}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto -mt-6 max-w-4xl px-4 relative">
        <SearchBar />
      </section>

      <section className="mx-auto mt-10 max-w-6xl px-4">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-black">آخرین آگهی‌ها</h2>
          <Link href="/ads" className="text-sm font-bold text-brand-600 hover:underline">همه آگهی‌ها ←</Link>
        </div>
        <Suspense fallback={<AdGridSkeleton />}>
          <LatestAds />
        </Suspense>
        <Banner placement="home" className="mt-10" />
      </section>

      <section className="mx-auto mt-14 grid max-w-6xl gap-4 px-4 sm:grid-cols-3">
        {[
          ["/pets/lost.webp", "آگهی بگذار", "عکس، محل و زمان گم شدن یا پیدا شدن حیوان را ثبت کن."],
          ["/pets/logo.svg", "دیده شو", "آگهی بعد از بررسی منتشر می‌شود و مردم همان محله می‌بینند."],
          ["/pets/found.webp", "برگردون خونه", "وقتی به خانه برگشت، آگهی را «به خانه برگشت» کن تا بقیه هم امیدوار شوند."],
        ].map(([icon, title, text]) => (
          <div key={title} className="rounded-2xl border border-stone-200 bg-white p-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={icon} alt="" className="h-14 w-14 rounded-xl object-cover" />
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
