import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import KindBadge from "@/components/KindBadge";
import ViewPing from "@/components/ViewPing";
import { isExpired } from "@/lib/ad-status";
import { getAd } from "@/lib/ads";
import { GENDER_LABELS, KIND_LABELS, SPECIES_EMOJI, SPECIES_LABELS } from "@/lib/constants";
import { faDigits, persianDate, timeAgo, toman } from "@/lib/format";
import { fileUrl } from "@/lib/pb";

export async function generateMetadata({ params }: PageProps<"/ads/[id]">): Promise<Metadata> {
  const ad = await getAd((await params).id);
  if (!ad) return { title: "آگهی پیدا نشد" };
  return {
    title: `${ad.title} - ${KIND_LABELS[ad.kind]} در ${ad.city}`,
    description: ad.description.slice(0, 160),
    openGraph: ad.photos[0] ? { images: [fileUrl(ad, ad.photos[0], "800x600")] } : undefined,
  };
}

export default function AdPage({ params }: PageProps<"/ads/[id]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-100" />}>
        <AdDetail params={params} />
      </Suspense>
    </div>
  );
}

async function AdDetail({ params }: { params: Promise<{ id: string }> }) {
  const ad = await getAd((await params).id);
  if (!ad) notFound();
  const resolved = ad.status === "resolved";
  const eventLabel = ad.kind === "lost" ? "تاریخ گم شدن" : "تاریخ پیدا شدن";

  const rows: [string, string][] = [
    ["حیوان", SPECIES_LABELS[ad.species]],
    ["نژاد", ad.breed],
    ["رنگ", ad.color],
    ["جنسیت", ad.gender ? GENDER_LABELS[ad.gender] : ""],
    ["سن", ad.age],
    ["محل", [ad.province, ad.city, ad.area].filter(Boolean).join("، ")],
    [eventLabel, persianDate(ad.event_date)],
  ];

  return (
    <article className="grid gap-6 md:grid-cols-2">
      <ViewPing id={ad.id} />
      <div className="space-y-2">
        {ad.photos.length ? (
          ad.photos.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p} src={fileUrl(ad, p, "800x600")} alt={ad.title} className="w-full rounded-2xl object-cover" />
          ))
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-brand-50 text-8xl">
            {SPECIES_EMOJI[ad.species]}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center gap-2">
          <KindBadge kind={ad.kind} resolved={resolved} />
          <span className="text-xs text-stone-400">{timeAgo(ad.created)} · {faDigits(ad.views)} بازدید</span>
        </div>
        <h1 className="mt-3 text-2xl font-black">{ad.title}</h1>

        {resolved && (
          <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            خبر خوب! این حیوان به خانه برگشته است. 🎉
          </p>
        )}

        {isExpired(ad) && (
          <p className="mt-3 rounded-xl bg-stone-100 p-3 text-sm text-stone-600">این آگهی منقضی شده و دیگر در لیست آگهی‌ها نمایش داده نمی‌شود.</p>
        )}

        {ad.reward > 0 && !resolved && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 font-bold text-amber-800">مژدگانی: {toman(ad.reward)}</p>
        )}

        <dl className="mt-5 divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
              <dt className="text-stone-500">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        {ad.description && (
          <p className="mt-5 whitespace-pre-line leading-8 text-stone-700">{ad.description}</p>
        )}

        {ad.contact_phone && !resolved && (
          <a
            href={`tel:${ad.contact_phone}`}
            className="mt-6 block rounded-xl bg-brand-600 py-3 text-center font-bold text-white hover:bg-brand-700"
          >
            📞 تماس: <span dir="ltr">{faDigits(ad.contact_phone)}</span>
          </a>
        )}

        <Link href="/ads" className="mt-4 block text-center text-sm text-stone-500 hover:underline">
          بازگشت به آگهی‌ها
        </Link>
      </div>
    </article>
  );
}
