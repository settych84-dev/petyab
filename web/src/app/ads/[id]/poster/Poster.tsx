"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { use, useEffect, useState } from "react";
import { GENDER_LABELS, SITE_NAME, SPECIES_IMAGE, SPECIES_LABELS } from "@/lib/constants";
import { faDigits, persianDate, toman } from "@/lib/format";
import { fileUrl } from "@/lib/pb";
import { browserPb } from "@/lib/pb-client";
import type { Ad } from "@/lib/types";
import { useAuth } from "@/lib/use-auth";

/** پوستر A4 برای چاپ و چسباندن در محله (یا ذخیره به‌صورت PDF) */
export default function Poster({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, ready } = useAuth();
  const [ad, setAd] = useState<Ad | null | "missing">(null);
  const [qr, setQr] = useState("");
  const [showPhone, setShowPhone] = useState(true);
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!ready) return;
    browserPb().collection("ads").getOne<Ad>(id, { requestKey: null })
      .then(setAd).catch(() => setAd("missing"));
  }, [id, ready, user]);

  useEffect(() => {
    const u = `${window.location.origin}/ads/${id}`;
    QRCode.toString(u, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1c1917", light: "#ffffff" } })
      .then((svg) => { setQr(svg); setUrl(u); })
      .catch(() => {});
  }, [id]);

  if (ad === "missing") {
    return <p className="mx-auto my-16 max-w-md text-center text-stone-500">آگهی پیدا نشد. <Link href="/ads" className="text-brand-700 underline">آگهی‌ها</Link></p>;
  }
  if (!ad) return <div className="mx-auto my-8 h-[80vh] max-w-3xl animate-pulse rounded-2xl bg-stone-100" />;

  const lost = ad.kind === "lost";
  const isOwner = user?.id === ad.owner;
  // شماره فقط برای خود صاحب آگهی در دسترس است و فقط اگر «فقط چت» را انتخاب نکرده باشد
  const phone = isOwner && ad.contact_method !== "chat" ? ad.contact_phone ?? "" : "";
  const color = lost ? "#dc2626" : "#0d9488";
  const rows: [string, string][] = [
    ["نژاد", ad.breed],
    ["رنگ", ad.color],
    ["جنسیت", ad.gender ? GENDER_LABELS[ad.gender] : ""],
    ["سن", ad.age],
    [lost ? "محل گم شدن" : "محل پیدا شدن", [ad.city, ad.area].filter(Boolean).join("، ")],
    [lost ? "تاریخ گم شدن" : "تاریخ پیدا شدن", persianDate(ad.event_date)],
  ];
  const desc = ad.description.length > 260 ? ad.description.slice(0, 260) + "…" : ad.description;
  const site = url ? new URL(url).host : "";

  return (
    <div className="poster-page mx-auto max-w-3xl px-4 py-6 print:p-0">
      {/* ابزارها؛ در چاپ دیده نمی‌شوند */}
      <div className="mb-4 space-y-3 rounded-2xl border border-stone-200 bg-white p-4 print:hidden">
        <p className="text-sm leading-7 text-stone-600">
          این پوستر را چاپ کنید و در محله، سوپرمارکت‌ها، دامپزشکی‌ها و پارک‌های نزدیک بچسبانید. با «ذخیره به‌صورت PDF» در پنجره‌ی چاپ،
          می‌توانید فایلش را در تلگرام و واتس‌اپ هم بفرستید.
        </p>
        {isOwner && ad.contact_method !== "chat" && (
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" checked={showPhone} onChange={(e) => setShowPhone(e.target.checked)} className="h-4 w-4 accent-brand-600" />
            شماره‌ی من روی پوستر نوشته شود
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => window.print()} className="rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white hover:bg-brand-700">
            🖨️ چاپ یا ذخیره PDF
          </button>
          <Link href={`/ads/${ad.id}`} className="rounded-xl border border-stone-300 px-5 py-2.5 font-bold hover:bg-stone-50">بازگشت به آگهی</Link>
        </div>
      </div>

      {/* خود پوستر */}
      <div className="poster @container mx-auto flex w-full flex-col overflow-hidden rounded-2xl border border-stone-300 bg-white shadow-sm print:h-[277mm] print:rounded-none print:border-0 print:shadow-none">
        <div className="py-4 text-center text-white" style={{ background: color }}>
          <p className="text-[clamp(2rem,8cqw,3.75rem)] font-black leading-tight">{lost ? `${SPECIES_LABELS[ad.species]} گم شده` : `${SPECIES_LABELS[ad.species]} پیدا شده`}</p>
          <p className="mt-1 text-[clamp(0.85rem,2.4cqw,1.15rem)] font-bold opacity-95">
            {lost ? "اگر دیدید، لطفاً خبر بدهید 🙏" : "صاحبش را می‌شناسید؟ لطفاً خبر بدهید 🙏"}
          </p>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3 p-[4%] print:pb-[2%]">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-stone-100 print:aspect-auto print:min-h-0 print:flex-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ad.photos[0] ? fileUrl(ad, ad.photos[0]) : SPECIES_IMAGE[ad.species]}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            {!ad.photos[0] && (
              <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-3 py-1 text-sm font-bold text-white">عکس نمونه</span>
            )}
          </div>

          {lost && ad.pet_name && (
            <p className="text-center text-[clamp(1.4rem,5cqw,2.5rem)] font-black">
              اسمش: <span style={{ color }}>{ad.pet_name}</span>
            </p>
          )}

          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[clamp(0.8rem,2.2cqw,1.05rem)]">
            {rows.filter(([, v]) => v).map(([k, v]) => (
              <p key={k} className="truncate"><span className="text-stone-500">{k}: </span><b>{v}</b></p>
            ))}
          </div>

          {desc && <p className="line-clamp-3 text-[clamp(0.75rem,2cqw,0.95rem)] leading-7 text-stone-700">{desc}</p>}

          {lost && ad.reward > 0 && (
            <div className="rounded-xl border-2 border-amber-400 bg-amber-50 p-2 text-center">
              <p className="text-[clamp(1.1rem,3.5cqw,1.75rem)] font-black text-amber-800">مژدگانی: {toman(ad.reward)}</p>
              <p className="text-[clamp(0.65rem,1.8cqw,0.8rem)] text-amber-800">پس از تحویل حضوری حیوان پرداخت می‌شود</p>
            </div>
          )}

          <div className="flex items-center gap-4 rounded-xl bg-stone-50 p-3">
            <div className="w-[22%] shrink-0 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
            <div className="min-w-0 flex-1">
              {phone && showPhone && (
                <p className="text-[clamp(1.3rem,4.5cqw,2.25rem)] font-black" dir="ltr" style={{ color, textAlign: "right" }}>
                  📞 {faDigits(phone.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3"))}
                </p>
              )}
              <p className="text-[clamp(0.8rem,2.2cqw,1.05rem)] font-bold">
                {phone && showPhone ? "یا کد را با دوربین گوشی اسکن کنید" : "برای تماس، کد را با دوربین گوشی اسکن کنید"}
              </p>
              <p className="mt-1 text-[clamp(0.7rem,1.9cqw,0.9rem)] text-stone-500">
                {SITE_NAME} · <span dir="ltr">{site}/ads/{ad.id}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
