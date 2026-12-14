"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import PhoneLogin from "@/components/new-ad/PhoneLogin";
import { inputCls } from "@/components/new-ad/StepDetails";
import { displayStatus } from "@/lib/ad-status";
import {
  GENDER_LABELS, KIND_LABELS, REJECT_REASONS, SPECIES_EMOJI, SPECIES_LABELS, STATUS_LABELS, STATUS_STYLES,
} from "@/lib/constants";
import { faDigits, persianDate, timeAgo, toman } from "@/lib/format";
import { fileUrl } from "@/lib/pb";
import { browserPb, errorMessage } from "@/lib/pb-client";
import type { Ad } from "@/lib/types";
import { useAuth } from "@/lib/use-auth";
import Messages from "./Messages";

type Tab = "pending" | "approved" | "rejected" | "resolved" | "all";
const TABS: [Tab, string][] = [
  ["pending", "در انتظار بررسی"],
  ["approved", "منتشر شده"],
  ["rejected", "رد شده"],
  ["resolved", "به خانه برگشته"],
  ["all", "همه"],
];

interface Stats { pending: number; active: number; resolved: number; today: number; total: number }

export default function AdminPanel() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("pending");
  const [ads, setAds] = useState<Ad[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState("");
  const [rejecting, setRejecting] = useState<{ id: string; reason: string } | null>(null);
  const [banning, setBanning] = useState("");
  const [rev, setRev] = useState(0); // بعد از هر کار مدیر، بخش‌های دیگر هم تازه می‌شوند
  // نمایش همه‌ی آگهی‌های یک کاربر
  const [ownerFilter, setOwnerFilter] = useState<{ id: string; phone: string } | null>(null);

  const load = useCallback(async () => {
    if (!user?.is_admin) return;
    const pb = browserPb();
    const [list, st] = await Promise.all([
      pb.collection("ads").getList<Ad>(1, 50, {
        filter: ownerFilter
          ? pb.filter("owner = {:o}", { o: ownerFilter.id })
          : tab === "all" ? "" : pb.filter("status = {:s}", { s: tab }),
        sort: tab === "pending" && !ownerFilter ? "created" : "-created",
        expand: "owner",
      }),
      pb.send<Stats>("/api/admin/stats", {}),
    ]);
    setAds(list.items);
    setStats(st);
  }, [tab, user, ownerFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  if (!ready) return null;
  if (!user) return <PhoneLogin description="ورود مدیر سایت" onDone={() => {}} onCancel={() => router.push("/")} />;
  if (!user.is_admin) {
    return <p className="rounded-2xl bg-red-50 p-6 text-center text-red-700">این صفحه فقط برای مدیر سایت است.</p>;
  }

  const run = async (key: string, fn: () => Promise<unknown>, okText: string) => {
    setBusy(key);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: okText });
      setRejecting(null);
      setBanning("");
      setRev((r) => r + 1);
      await load();
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e) });
    } finally {
      setBusy("");
    }
  };
  const pb = browserPb();
  const post = (path: string, body?: object) => pb.send(path, { method: "POST", body });
  const btn = "rounded-lg px-3 py-2 text-sm font-bold transition disabled:opacity-50";

  return (
    <div>
      <h1 className="mb-6 text-2xl font-black">مدیریت سایت</h1>

      {/* آمار */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["در انتظار بررسی", stats?.pending, "text-amber-600"],
          ["آگهی فعال", stats?.active, "text-brand-700"],
          ["به خانه برگشته 🏠", stats?.resolved, "text-emerald-700"],
          ["ثبت‌شده امروز", stats?.today, "text-stone-700"],
        ].map(([label, n, color]) => (
          <div key={label as string} className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className={`text-3xl font-black ${color}`}>{n === undefined ? "…" : faDigits(n as number)}</div>
            <div className="mt-1 text-sm text-stone-500">{label}</div>
          </div>
        ))}
      </div>

      {/* زبانه‌ها */}
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-stone-200">
        {TABS.map(([t, label]) => (
          <button
            key={t}
            onClick={() => { setTab(t); setAds(null); setMsg(null); setOwnerFilter(null); }}
            className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-bold ${tab === t ? "border-brand-600 text-brand-700" : "border-transparent text-stone-500 hover:text-stone-800"}`}
          >
            {label}
            {t === "pending" && stats?.pending ? <span className="mr-1 rounded-full bg-amber-500 px-1.5 text-xs text-white">{faDigits(stats.pending)}</span> : null}
          </button>
        ))}
      </div>

      {ownerFilter && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">
          همه‌ی آگهی‌های کاربر <b dir="ltr">{faDigits(ownerFilter.phone)}</b>
          <button onClick={() => { setOwnerFilter(null); setAds(null); }} className="mr-auto rounded-lg border border-brand-200 bg-white px-2 py-1 text-xs">✕ بستن</button>
        </div>
      )}

      {msg && <p className={`mb-4 rounded-xl p-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}

      {ads === null ? (
        <div className="h-64 animate-pulse rounded-2xl bg-stone-100" />
      ) : ads.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-stone-500">
          {tab === "pending" ? "آگهی در انتظاری نیست. 👌" : "آگهی‌ای نیست."}
        </p>
      ) : (
        <ul className="space-y-4">
          {ads.map((ad) => {
            const st = displayStatus(ad);
            const info: [string, string][] = [
              ["نوع", `${KIND_LABELS[ad.kind]} · ${SPECIES_EMOJI[ad.species]} ${SPECIES_LABELS[ad.species]}`],
              ["اسم", ad.pet_name ?? ""],
              ["نژاد / رنگ", [ad.breed, ad.color].filter(Boolean).join(" · ")],
              ["جنسیت / سن", [ad.gender ? GENDER_LABELS[ad.gender] : "", ad.age].filter(Boolean).join(" · ")],
              ["محل", [ad.province, ad.city, ad.area].filter(Boolean).join("، ")],
              ["تاریخ", persianDate(ad.event_date)],
              ["مژدگانی", ad.reward ? toman(ad.reward) : ""],
              ["تلفن آگهی", faDigits(ad.contact_phone ?? "")],
            ];
            const owner = ad.expand?.owner;
            return (
              <li key={ad.id} className="rounded-2xl border border-stone-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_STYLES[st]}`}>{STATUS_LABELS[st]}</span>
                  <span className="text-xs text-stone-400">ثبت: {timeAgo(ad.created)}</span>
                  {ad.similar_count ? (
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-800">
                      ⚠️ این کاربر {faDigits(ad.similar_count)} آگهی فعال مشابه دارد (احتمال تکراری)
                    </span>
                  ) : null}
                  {owner?.is_banned && <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">کاربر مسدود</span>}
                  <Link href={`/ads/${ad.id}`} target="_blank" className="mr-auto text-xs text-brand-700 hover:underline">مشاهده در سایت ↗</Link>
                </div>
                <h3 className="mt-2 text-lg font-black">{ad.title}</h3>

                <div className="mt-3 grid gap-4 sm:grid-cols-[1fr_1.2fr]">
                  <div className="grid grid-cols-3 gap-2">
                    {ad.photos.length ? ad.photos.map((p) => (
                      <a key={p} href={fileUrl(ad, p)} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={fileUrl(ad, p, "400x300")} alt="" className="aspect-square w-full rounded-lg object-cover" />
                      </a>
                    )) : <div className="col-span-3 rounded-lg bg-stone-50 p-4 text-center text-sm text-stone-400">بدون عکس</div>}
                  </div>
                  <div>
                    <dl className="text-sm">
                      {info.filter(([, v]) => v).map(([k, v]) => (
                        <div key={k} className="flex gap-2 py-0.5"><dt className="w-24 shrink-0 text-stone-500">{k}</dt><dd className="font-medium">{v}</dd></div>
                      ))}
                    </dl>
                    {ad.description && <p className="mt-2 whitespace-pre-line rounded-lg bg-stone-50 p-2 text-sm leading-7">{ad.description}</p>}
                    {ad.reject_reason && <p className="mt-2 text-sm text-red-700">دلیل رد: {ad.reject_reason}</p>}
                    {owner && !ownerFilter && (
                      <button onClick={() => { setOwnerFilter({ id: owner.id, phone: owner.phone }); setAds(null); }}
                        className="mt-2 text-xs text-brand-700 hover:underline">
                        همه‌ی آگهی‌های این کاربر ({faDigits(owner.phone)}) ←
                      </button>
                    )}
                  </div>
                </div>

                {rejecting?.id === ad.id ? (
                  <div className="mt-4 rounded-xl bg-red-50 p-3">
                    <p className="mb-2 text-sm font-bold text-red-800">دلیل رد آگهی:</p>
                    <div className="flex flex-wrap gap-2">
                      {REJECT_REASONS.map((r) => (
                        <button key={r} onClick={() => setRejecting({ id: ad.id, reason: r })}
                          className={`rounded-full border px-3 py-1 text-xs ${rejecting.reason === r ? "border-red-600 bg-red-600 text-white" : "border-red-200 bg-white"}`}>
                          {r}
                        </button>
                      ))}
                    </div>
                    <input className={`${inputCls} mt-2 text-sm`} placeholder="یا دلیل دیگر را بنویسید…" value={rejecting.reason}
                      onChange={(e) => setRejecting({ id: ad.id, reason: e.target.value })} />
                    <div className="mt-2 flex gap-2">
                      <button disabled={!rejecting.reason || !!busy} className={`${btn} bg-red-600 text-white hover:bg-red-700`}
                        onClick={() => run(ad.id, () => post(`/api/admin/ads/${ad.id}/reject`, { reason: rejecting.reason }), "آگهی رد شد.")}>
                        ثبت رد
                      </button>
                      <button className={`${btn} border border-stone-300 bg-white`} onClick={() => setRejecting(null)}>انصراف</button>
                    </div>
                  </div>
                ) : banning === ad.id && owner ? (
                  <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
                    <p>
                      کاربر <b dir="ltr">{faDigits(owner.phone)}</b> مسدود شود؟ دیگر نمی‌تواند آگهی بگذارد و همه‌ی آگهی‌های فعالش رد
                      می‌شوند. بعداً از بخش «کاربران مسدود» می‌توانید آزادش کنید.
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button disabled={!!busy} className={`${btn} bg-red-600 text-white hover:bg-red-700`}
                        onClick={() => run(ad.id, () => post(`/api/admin/users/${owner.id}/ban`, { banned: true }), "کاربر مسدود شد. 🚫")}>
                        بله، مسدود شود
                      </button>
                      <button className={`${btn} border border-stone-300 bg-white`} onClick={() => setBanning("")}>انصراف</button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                    {(ad.status === "pending" || ad.status === "rejected") && (
                      <button disabled={!!busy} className={`${btn} bg-brand-600 text-white hover:bg-brand-700`}
                        onClick={() => run(ad.id, () => post(`/api/admin/ads/${ad.id}/approve`), "آگهی تأیید و منتشر شد. ✅")}>
                        ✓ تأیید و انتشار
                      </button>
                    )}
                    {ad.status !== "rejected" && ad.status !== "resolved" && (
                      <button disabled={!!busy} className={`${btn} border border-red-300 text-red-700 hover:bg-red-50`}
                        onClick={() => setRejecting({ id: ad.id, reason: "" })}>
                        ✕ رد
                      </button>
                    )}
                    {ad.status === "approved" && (
                      <button disabled={!!busy} className={`${btn} border border-amber-300 text-amber-800 hover:bg-amber-50`}
                        onClick={() => run(ad.id, () => post(`/api/admin/ads/${ad.id}/bump`), "آگهی نردبان شد. ⬆️")}>
                        ⬆️ نردبان رایگان
                      </button>
                    )}
                    {owner && !owner.is_banned && (
                      <button disabled={!!busy} className={`${btn} mr-auto text-red-600 hover:bg-red-50`} onClick={() => setBanning(ad.id)}>
                        🚫 مسدود کردن کاربر
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Messages />
      <BannedUsers rev={rev} onChange={load} />
      <Settings />
    </div>
  );
}

/** کاربران مسدود و آزاد کردنشان */
function BannedUsers({ rev, onChange }: { rev: number; onChange: () => void }) {
  const [users, setUsers] = useState<{ id: string; phone: string; updated: string }[] | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    browserPb().collection("users").getList(1, 100, { filter: "is_banned = true", sort: "-updated" })
      .then((r) => setUsers(r.items.map((u) => ({ id: u.id, phone: u.phone, updated: u.updated }))))
      .catch(() => setUsers([]));
  }, [rev]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(load, [load]);

  const unban = async (id: string) => {
    setErr("");
    try {
      await browserPb().send(`/api/admin/users/${id}/ban`, { method: "POST", body: { banned: false } });
      load();
      onChange();
    } catch (e) {
      setErr(errorMessage(e));
    }
  };

  return (
    <section className="mt-10 rounded-2xl border border-stone-200 bg-white p-4">
      <h2 className="font-black">کاربران مسدود</h2>
      {err && <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      {!users ? null : users.length === 0 ? (
        <p className="mt-2 text-sm text-stone-500">کاربر مسدودی نیست.</p>
      ) : (
        <ul className="mt-3 divide-y divide-stone-100">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-2 text-sm">
              <span dir="ltr" className="font-bold">{faDigits(u.phone)}</span>
              <span className="text-xs text-stone-400">{timeAgo(u.updated)}</span>
              <button onClick={() => unban(u.id)} className="mr-auto rounded-lg border border-stone-300 px-3 py-1 text-xs font-bold hover:bg-stone-50">
                آزاد کردن
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** تنظیمات سایت: قیمت نردبان و مدت نمایش آگهی */
function Settings() {
  const [rec, setRec] = useState<{ id: string; bump_price: number; ad_days: number } | null>(null);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    browserPb().collection("site_settings").getFirstListItem("").then((r) =>
      setRec({ id: r.id, bump_price: r.bump_price, ad_days: r.ad_days }),
    ).catch(() => {});
  }, []);

  if (!rec) return null;
  const save = async () => {
    setSaved("");
    try {
      await browserPb().collection("site_settings").update(rec.id, { bump_price: rec.bump_price, ad_days: rec.ad_days });
      setSaved("ذخیره شد ✓");
    } catch (e) {
      setSaved(errorMessage(e));
    }
  };
  const num = (s: string) => Number(s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/\D/g, "")) || 0;

  return (
    <section className="mt-10 rounded-2xl border border-stone-200 bg-white p-4">
      <h2 className="font-black">تنظیمات</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold">
          قیمت نردبان (تومان)
          <input inputMode="numeric" className={inputCls} value={rec.bump_price} onChange={(e) => setRec({ ...rec, bump_price: num(e.target.value) })} />
        </label>
        <label className="block text-sm font-bold">
          مدت نمایش هر آگهی (روز)
          <input inputMode="numeric" className={inputCls} value={rec.ad_days} onChange={(e) => setRec({ ...rec, ad_days: num(e.target.value) })} />
        </label>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button onClick={save} className="rounded-xl bg-brand-600 px-5 py-2 font-bold text-white hover:bg-brand-700">ذخیره تنظیمات</button>
        <span className="text-sm text-stone-500">{saved}</span>
      </div>
    </section>
  );
}
