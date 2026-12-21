"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import JalaliDatePicker from "@/components/JalaliDatePicker";
import { inputCls } from "@/components/new-ad/StepDetails";
import { faDigits, persianDate } from "@/lib/format";
import { fileUrl } from "@/lib/pb";
import { browserPb, errorMessage } from "@/lib/pb-client";

interface BannerRec {
  id: string;
  collectionId: string;
  title: string;
  image: string;
  link: string;
  placement: string[];
  starts_at: string;
  ends_at: string;
  active: boolean;
  clicks: number;
}

const PLACES: [string, string][] = [["home", "صفحه اصلی"], ["list", "فهرست آگهی‌ها"], ["ad", "صفحه‌ی هر آگهی"]];
const empty = { title: "", link: "https://", placement: ["home"], starts_at: "", ends_at: "" };

const validLink = (s: string) => {
  try {
    const u = new URL(s);
    return (u.protocol === "https:" || u.protocol === "http:") && Boolean(u.hostname);
  } catch {
    return false;
  }
};

const status = (b: BannerRec) => {
  const now = Date.now();
  if (!b.active) return ["خاموش", "bg-stone-100 text-stone-500"];
  if (b.starts_at && new Date(b.starts_at.replace(" ", "T")).getTime() > now) return ["هنوز شروع نشده", "bg-amber-100 text-amber-800"];
  if (b.ends_at && new Date(b.ends_at.replace(" ", "T")).getTime() < now) return ["تمام شده", "bg-stone-100 text-stone-500"];
  return ["در حال نمایش", "bg-emerald-100 text-emerald-800"];
};

/** مدیریت تبلیغات (بنرها) */
export default function Banners() {
  const [items, setItems] = useState<BannerRec[] | null>(null);
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [deleting, setDeleting] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    browserPb().collection("banners").getFullList<BannerRec>({ sort: "-created", requestKey: null })
      .then(setItems).catch(() => setItems([]));
  }, []);
  useEffect(load, [load]);

  const save = async () => {
    setMsg("");
    if (!form.title.trim()) return setMsg("اسم تبلیغ‌دهنده را بنویسید.");
    if (!file) return setMsg("عکس بنر را انتخاب کنید.");
    if (!validLink(form.link.trim())) return setMsg("لینک سایت تبلیغ‌دهنده درست نیست. باید با https:// شروع شود.");
    if (!form.placement.length) return setMsg("حداقل یک جا برای نمایش انتخاب کنید.");
    if (form.starts_at && form.ends_at && form.ends_at <= form.starts_at) return setMsg("تاریخ پایان باید بعد از تاریخ شروع باشد.");
    try {
      await browserPb().collection("banners").create({
        title: form.title.trim(),
        link: form.link.trim(),
        placement: form.placement,
        starts_at: form.starts_at ? `${form.starts_at} 00:00:00.000Z` : "",
        ends_at: form.ends_at ? `${form.ends_at} 23:59:59.000Z` : "",
        active: true,
        image: file,
      });
      setForm(empty);
      setFile(null);
      setOpen(false);
      load();
    } catch (e) {
      setMsg(errorMessage(e));
    }
  };

  const toggle = async (b: BannerRec) => {
    await browserPb().collection("banners").update(b.id, { active: !b.active }).catch(() => {});
    load();
  };
  const remove = async (id: string) => {
    setDeleting("");
    await browserPb().collection("banners").delete(id).catch(() => {});
    load();
  };

  return (
    <section className="mt-10 rounded-2xl border border-stone-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-black">📢 تبلیغات</h2>
        {!open && (
          <button onClick={() => setOpen(true)} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700">
            + تبلیغ جدید
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-stone-500">
        بنرهای فعال در جاهایی که انتخاب می‌کنید نمایش داده می‌شوند و روی هر کدام برچسب «تبلیغ» می‌خورد. اگر تبلیغی نباشد، آن جا خالی می‌ماند.
      </p>

      {open && (
        <div className="mt-4 grid gap-3 rounded-xl bg-stone-50 p-4 sm:grid-cols-2">
          <label className="block text-sm font-bold">
            اسم تبلیغ‌دهنده
            <input className={inputCls} value={form.title} maxLength={100} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="block text-sm font-bold">
            لینک سایت یا صفحه‌ی تبلیغ‌دهنده
            <input dir="ltr" className={inputCls} value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
          </label>
          <div className="text-sm font-bold sm:col-span-2">
            عکس بنر <span className="font-normal text-stone-400">(بهترین اندازه: ۱۲۰۰ در ۲۰۰ پیکسل، حداکثر ۲ مگابایت)</span>
            <div className="mt-1 flex items-center gap-3">
              <button type="button" onClick={() => fileInput.current?.click()} className="rounded-xl border border-stone-300 bg-white px-4 py-2 font-bold hover:bg-stone-100">
                انتخاب عکس
              </button>
              <span className="truncate text-xs font-normal text-stone-500">{file?.name ?? "عکسی انتخاب نشده"}</span>
            </div>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <div className="text-sm font-bold sm:col-span-2">
            کجا نمایش داده شود؟
            <div className="mt-1 flex flex-wrap gap-2">
              {PLACES.map(([v, l]) => {
                const on = form.placement.includes(v);
                return (
                  <button key={v} type="button" aria-pressed={on}
                    onClick={() => setForm({ ...form, placement: on ? form.placement.filter((x) => x !== v) : [...form.placement, v] })}
                    className={`rounded-lg border-2 px-3 py-1.5 font-normal ${on ? "border-brand-600 bg-brand-50" : "border-stone-200 bg-white"}`}>
                    {on ? "✓ " : ""}{l}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="text-sm font-bold">
            از تاریخ <span className="font-normal text-stone-400">(خالی = از همین حالا)</span>
            <JalaliDatePicker allowFuture className={inputCls} value={form.starts_at} onChange={(v) => setForm({ ...form, starts_at: v })} />
          </div>
          <div className="text-sm font-bold">
            تا تاریخ <span className="font-normal text-stone-400">(خالی = بدون پایان)</span>
            <JalaliDatePicker allowFuture className={inputCls} value={form.ends_at} onChange={(v) => setForm({ ...form, ends_at: v })} />
          </div>
          {msg && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700 sm:col-span-2">{msg}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <button onClick={save} className="rounded-xl bg-brand-600 px-5 py-2 font-bold text-white hover:bg-brand-700">ذخیره و نمایش</button>
            <button onClick={() => { setOpen(false); setMsg(""); }} className="rounded-xl border border-stone-300 px-5 py-2 font-bold hover:bg-white">انصراف</button>
          </div>
        </div>
      )}

      {items && items.length === 0 && !open && <p className="mt-3 text-sm text-stone-500">هنوز تبلیغی اضافه نشده.</p>}
      {items && items.length > 0 && (
        <ul className="mt-4 space-y-3">
          {items.map((b) => {
            const [label, cls] = status(b);
            return (
              <li key={b.id} className="rounded-xl border border-stone-200 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fileUrl(b, b.image)} alt="" className="aspect-[6/1] w-full rounded-lg object-cover" />
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <b>{b.title}</b>
                  <span className={`rounded px-1.5 text-xs ${cls}`}>{label}</span>
                  <span className="text-xs text-stone-500">{b.placement.map((p) => PLACES.find(([v]) => v === p)?.[1]).join("، ")}</span>
                  <span className="text-xs text-stone-500">· {faDigits(b.clicks)} کلیک</span>
                  {(b.starts_at || b.ends_at) && (
                    <span className="text-xs text-stone-500">
                      · {b.starts_at ? persianDate(b.starts_at) : "از حالا"} تا {b.ends_at ? persianDate(b.ends_at) : "همیشه"}
                    </span>
                  )}
                  <span className="mr-auto flex gap-1">
                    <button onClick={() => toggle(b)} className="rounded-lg border border-stone-300 px-2 py-1 text-xs font-bold hover:bg-stone-50">
                      {b.active ? "خاموش کن" : "روشن کن"}
                    </button>
                    {deleting === b.id ? (
                      <button onClick={() => remove(b.id)} className="rounded-lg bg-red-600 px-2 py-1 text-xs font-bold text-white">مطمئنم، پاک کن</button>
                    ) : (
                      <button onClick={() => setDeleting(b.id)} className="rounded-lg border border-red-200 px-2 py-1 text-xs font-bold text-red-600 hover:bg-red-50">حذف</button>
                    )}
                  </span>
                </div>
                <a href={b.link} target="_blank" rel="noopener noreferrer" dir="ltr" className="mt-1 block truncate text-left text-xs text-brand-700 hover:underline">{b.link}</a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
