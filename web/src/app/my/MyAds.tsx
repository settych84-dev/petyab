"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import PhoneLogin from "@/components/new-ad/PhoneLogin";
import ShareButtons from "@/components/ShareButtons";
import { daysLeft, displayStatus, isExpired } from "@/lib/ad-status";
import { SPECIES_EMOJI, STATUS_LABELS, STATUS_STYLES } from "@/lib/constants";
import { faDigits, timeAgo, toman } from "@/lib/format";
import { fileUrl } from "@/lib/pb";
import { browserPb, errorMessage } from "@/lib/pb-client";
import type { Ad } from "@/lib/types";
import { useAuth } from "@/lib/use-auth";

export default function MyAds() {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const [ads, setAds] = useState<Ad[] | null>(null);
  const [bumpPrice, setBumpPrice] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState("");
  const [confirmDelete, setConfirmDelete] = useState("");
  const [confirmBump, setConfirmBump] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    const pb = browserPb();
    const list = await pb.collection("ads").getFullList<Ad>({ filter: pb.filter("owner = {:id}", { id: user.id }), sort: "-created" });
    setAds(list);
    try {
      const s = await pb.collection("site_settings").getFirstListItem("");
      setBumpPrice(s.bump_price ?? 0);
    } catch {}
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  if (!ready) return null;
  if (!user) {
    return <PhoneLogin description="برای دیدن و مدیریت آگهی‌هایتان وارد شوید." onDone={() => {}} onCancel={() => router.push("/")} />;
  }

  const act = async (id: string, action: "resolve" | "renew" | "bump" | "delete", okText: string) => {
    setBusy(id + action);
    setMsg(null);
    try {
      const pb = browserPb();
      if (action === "delete") await pb.collection("ads").delete(id);
      else await pb.send(`/api/ads/${id}/${action}`, { method: "POST" });
      setMsg({ ok: true, text: okText });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e) });
    } finally {
      setBusy("");
      setConfirmDelete("");
      setConfirmBump("");
    }
  };

  const btn = "rounded-lg border px-3 py-1.5 text-xs font-bold transition disabled:opacity-50";

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black">آگهی‌های من</h1>
          <p className="mt-1 text-sm text-stone-500" dir="ltr">{faDigits(user.phone ?? "")}</p>
        </div>
        <button onClick={logout} className="text-sm text-stone-500 hover:text-red-600 hover:underline">خروج از حساب</button>
      </div>

      {msg && (
        <p className={`mb-4 rounded-xl p-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>
      )}

      {ads === null ? (
        <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-stone-100" />)}</div>
      ) : ads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 p-10 text-center">
          <p className="text-stone-500">هنوز آگهی‌ای ثبت نکرده‌اید.</p>
          <Link href="/new" className="mt-4 inline-block rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white hover:bg-brand-700">ثبت آگهی</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {ads.map((ad) => {
            const st = displayStatus(ad);
            const left = daysLeft(ad);
            const approved = ad.status === "approved";
            const canRenew = approved && left !== null && left <= 3;
            return (
              <li key={ad.id} className="rounded-2xl border border-stone-200 bg-white p-3">
                <div className="flex gap-3">
                  <Link href={`/ads/${ad.id}`} className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-brand-50">
                    {ad.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={fileUrl(ad, ad.photos[0], "400x300")} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-4xl">{SPECIES_EMOJI[ad.species]}</div>
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS_STYLES[st]}`}>{STATUS_LABELS[st]}</span>
                      <span className="text-xs text-stone-400">{timeAgo(ad.created)} · {faDigits(ad.views)} بازدید</span>
                    </div>
                    <Link href={`/ads/${ad.id}`} className="mt-1 block truncate font-bold hover:text-brand-700">{ad.title}</Link>
                    {approved && left !== null && left > 0 && (
                      <p className="text-xs text-stone-500">{faDigits(left)} روز تا پایان نمایش</p>
                    )}
                    {ad.status === "rejected" && ad.reject_reason && (
                      <p className="mt-1 text-xs text-red-700">دلیل: {ad.reject_reason}. می‌توانید آگهی را ویرایش کنید تا دوباره بررسی شود.</p>
                    )}
                    {ad.status === "pending" && <p className="text-xs text-stone-500">بعد از بررسی منتشر می‌شود.</p>}
                    {isExpired(ad) && left !== null && (
                      <p className="mt-1 text-xs font-bold text-amber-700">
                        نمایش آگهی تمام شده. اگر تا {faDigits(Math.max(0, 7 + left))} روز دیگر تمدید نشود، خودکار حذف می‌شود.
                      </p>
                    )}
                  </div>
                </div>

                {approved && !isExpired(ad) && (
                  <div className="mt-3 overflow-x-auto">
                    <ShareButtons compact path={`/ads/${ad.id}`} text={`${ad.kind === "lost" ? "🆘 گمشده" : "🐾 پیدا شده"}: ${ad.title} - ${ad.city}`} />
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                  {approved && !isExpired(ad) && (
                    <button disabled={!!busy} onClick={() => act(ad.id, "resolve", "تبریک! خیلی خوشحالیم که به خانه برگشت. 🏠")} className={`${btn} border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100`}>
                      {ad.kind === "lost" ? "حیوانم پیدا شد 🏠" : "صاحبش پیدا شد 🏠"}
                    </button>
                  )}
                  {canRenew && (
                    <button disabled={!!busy} onClick={() => act(ad.id, "renew", "آگهی تمدید شد.")} className={`${btn} border-brand-300 text-brand-700 hover:bg-brand-50`}>
                      تمدید رایگان
                    </button>
                  )}
                  {approved && (
                    confirmBump === ad.id ? (
                      <span className="flex items-center gap-2 text-xs">
                        نردبان با هزینه {toman(bumpPrice)}؟
                        <button disabled={!!busy} onClick={() => act(ad.id, "bump", "آگهی نردبان شد و به بالای لیست رفت. ⬆️")} className={`${btn} border-brand-600 bg-brand-600 text-white`}>پرداخت</button>
                        <button onClick={() => setConfirmBump("")} className={`${btn} border-stone-300`}>انصراف</button>
                      </span>
                    ) : (
                      <button disabled={!!busy} onClick={() => setConfirmBump(ad.id)} className={`${btn} border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100`}>
                        ⬆️ نردبان
                      </button>
                    )
                  )}
                  {ad.status !== "resolved" && (
                    <Link href={`/my/edit/${ad.id}`} className={`${btn} border-stone-300 hover:bg-stone-50`}>ویرایش</Link>
                  )}
                  {confirmDelete === ad.id ? (
                    <span className="flex items-center gap-2 text-xs">
                      مطمئنید؟
                      <button disabled={!!busy} onClick={() => act(ad.id, "delete", "آگهی حذف شد.")} className={`${btn} border-red-600 bg-red-600 text-white`}>بله، حذف</button>
                      <button onClick={() => setConfirmDelete("")} className={`${btn} border-stone-300`}>انصراف</button>
                    </span>
                  ) : (
                    <button onClick={() => setConfirmDelete(ad.id)} className={`${btn} border-stone-300 text-red-600 hover:bg-red-50`}>حذف</button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
