"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { CONTACT_METHODS, GENDER_LABELS, PROVINCES } from "@/lib/constants";
import { faDigits } from "@/lib/format";
import { compressImage, tempId } from "@/lib/image";
import CityPicker from "@/components/CityPicker";
import SearchSelect from "@/components/SearchSelect";
import JalaliDatePicker from "@/components/JalaliDatePicker";
import { finalTitle, MAX_PHOTOS, type Draft, type Photo } from "./types";

const LocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-xl bg-stone-100" />,
});

export const inputCls =
  "mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100";

function Field({ label, required, hint, children, asDiv }: { label: string; required?: boolean; hint?: string; children: React.ReactNode; asDiv?: boolean }) {
  const Tag = asDiv ? "div" : "label";
  return (
    <Tag className="block text-sm font-bold text-stone-700">
      {label} {required && <span className="text-red-500">*</span>}
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-stone-400">{hint}</span>}
    </Tag>
  );
}

export default function StepDetails({
  draft,
  update,
  photos,
  setPhotos,
  errors,
}: {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
  photos: Photo[];
  setPhotos: (p: Photo[]) => void;
  errors: Partial<Record<keyof Draft, string>>;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    setBusy(true);
    setPhotoError("");
    const room = MAX_PHOTOS - photos.length;
    const next = [...photos];
    let failed = 0;
    for (const f of Array.from(files).slice(0, room)) {
      // بعضی گوشی‌ها نوع فایل را خالی می‌فرستند؛ فقط فایل‌هایی که قطعاً عکس نیستند رد می‌شوند
      if (f.type && !f.type.startsWith("image/")) { failed++; continue; }
      try {
        const small = await compressImage(f);
        next.push({ id: tempId(), file: small, preview: URL.createObjectURL(small) });
      } catch {
        // اگر مرورگر نتوانست عکس را کوچک کند ولی فرمتش قابل قبول است، خود عکس فرستاده می‌شود
        if (["image/jpeg", "image/png", "image/webp"].includes(f.type) && f.size <= 5 * 1024 * 1024) {
          next.push({ id: tempId(), file: f, preview: URL.createObjectURL(f) });
        } else failed++;
      }
    }
    setPhotos(next);
    setBusy(false);
    if (failed) setPhotoError("این عکس باز نشد. لطفاً یک عکس دیگر (JPG یا PNG) انتخاب کنید.");
    if (fileInput.current) fileInput.current.value = "";
  };

  const removePhoto = (id: string) => {
    const p = photos.find((x) => x.id === id);
    if (p?.file) URL.revokeObjectURL(p.preview);
    setPhotos(photos.filter((x) => x.id !== id));
  };

  const err = (k: keyof Draft) => errors[k] && <span className="mt-1 block text-xs font-normal text-red-600">{errors[k]}</span>;
  const isLost = draft.kind === "lost";

  return (
    <div className="space-y-6">
      {/* عکس‌ها */}
      <section>
        <h2 className="mb-1 font-bold">عکس‌ها</h2>
        <p className="mb-3 text-xs text-stone-500">
          تا {faDigits(MAX_PHOTOS)} عکس. عکس واضح شانس پیدا شدن را خیلی بیشتر می‌کند. عکس اول، عکس اصلی آگهی است.
        </p>
        <div className="grid grid-cols-3 gap-3">
          {photos.map((p, i) => (
            <div key={p.id} className="relative aspect-square overflow-hidden rounded-xl border border-stone-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.preview} alt="" className="h-full w-full object-cover" />
              {i === 0 && <span className="absolute bottom-1 right-1 rounded-md bg-brand-600 px-1.5 text-[10px] font-bold text-white">اصلی</span>}
              <button
                type="button"
                onClick={() => removePhoto(p.id)}
                className="absolute left-1 top-1 h-7 w-7 rounded-full bg-black/60 text-white hover:bg-black/80"
                aria-label="حذف عکس"
              >
                ✕
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInput.current?.click()}
              className="flex aspect-square flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 text-stone-500 hover:border-brand-400 hover:text-brand-700"
            >
              <span className="text-3xl">{busy ? "⏳" : "📷"}</span>
              <span className="mt-1 text-xs font-bold">{busy ? "در حال آماده‌سازی…" : "افزودن عکس"}</span>
            </button>
          )}
        </div>
        <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />
        {photoError && <p className="mt-2 text-sm text-red-600">{photoError}</p>}
      </section>

      {/* مشخصات */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="عنوان آگهی" hint="اختیاری. اگر خالی بگذارید، خودمان می‌نویسیم.">
            <input className={inputCls} value={draft.title} maxLength={120} placeholder={finalTitle({ ...draft, title: "" })} onChange={(e) => update({ title: e.target.value })} />
            {err("title")}
          </Field>
        </div>
        {isLost && (
          <Field label="اسم حیوان" hint="اسمی که به آن واکنش نشان می‌دهد">
            <input className={inputCls} value={draft.pet_name} maxLength={40} placeholder="مثلاً ملوس" onChange={(e) => update({ pet_name: e.target.value })} />
            {err("pet_name")}
          </Field>
        )}
        <Field label="نژاد">
          <input className={inputCls} value={draft.breed} maxLength={80} placeholder="اگر می‌دانید" onChange={(e) => update({ breed: e.target.value })} />
          {err("breed")}
        </Field>
        <Field label="رنگ">
          <input className={inputCls} value={draft.color} maxLength={80} onChange={(e) => update({ color: e.target.value })} />
          {err("color")}
        </Field>
        <Field label="جنسیت">
          <select className={inputCls} value={draft.gender} onChange={(e) => update({ gender: e.target.value as Draft["gender"] })}>
            <option value="">انتخاب کنید</option>
            {Object.entries(GENDER_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="سن تقریبی">
          <input className={inputCls} value={draft.age} maxLength={40} placeholder="مثلاً ۲ سال" onChange={(e) => update({ age: e.target.value })} />
          {err("age")}
        </Field>
      </section>

      {/* محل */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Field asDiv label="استان" required>
          <SearchSelect
            className={inputCls}
            options={PROVINCES}
            value={draft.province}
            onChange={(province) => update({ province, city: "" })}
            placeholder="انتخاب یا جستجوی استان"
            emptyText="استانی با این اسم پیدا نشد."
          />
          {err("province")}
        </Field>
        <Field asDiv label="شهر" required>
          <CityPicker className={inputCls} province={draft.province} value={draft.city} onChange={(city) => update({ city })} />
          {err("city")}
        </Field>
        <Field label="محله">
          <input className={inputCls} value={draft.area} maxLength={120} onChange={(e) => update({ area: e.target.value })} />
          {err("area")}
        </Field>
        <div className="sm:col-span-3">
          <p className="mb-1 text-sm font-bold text-stone-700">
            {isLost ? "آخرین جایی که دیده شده" : "جایی که پیدا شده"} <span className="font-normal text-stone-400">(اختیاری)</span>
          </p>
          <LocationPicker lat={draft.lat} lon={draft.lon} onChange={(lat, lon) => update({ lat, lon })} />
        </div>
      </section>

      {/* زمان، مژدگانی، توضیحات */}
      <section className="grid gap-4 sm:grid-cols-2">
        <Field asDiv required label={isLost ? "تاریخ گم شدن" : "تاریخ پیدا شدن"} hint="حداکثر تا یک سال پیش">
          <JalaliDatePicker
            className={inputCls}
            value={draft.event_date}
            onChange={(iso) => update({ event_date: iso })}
          />
          {err("event_date")}
        </Field>
        {isLost && (
          <Field label="مژدگانی (تومان)" hint="اختیاری">
            <input
              inputMode="numeric"
              className={inputCls}
              value={draft.reward}
              onChange={(e) => update({ reward: e.target.value.replace(/[^\d۰-۹]/g, "") })}
            />
            {err("reward")}
          </Field>
        )}
        <div className="sm:col-span-2">
          <Field label="توضیحات" hint="قلاده، علامت خاص، رفتار و هر چیزی که به شناختنش کمک می‌کند. شماره تلفن و لینک ننویسید.">
            <textarea
              rows={5}
              className={inputCls}
              value={draft.description}
              maxLength={3000}
              onChange={(e) => update({ description: e.target.value })}
            />
            {err("description")}
          </Field>
        </div>
      </section>

      {/* روش تماس */}
      <section>
        <p className="text-sm font-bold text-stone-700">
          دیگران چطور با شما تماس بگیرند؟ <span className="text-red-500">*</span>
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {CONTACT_METHODS.map((m) => {
            const active = (draft.contact_method || "both") === m.value;
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={active}
                onClick={() => update({ contact_method: m.value })}
                className={`rounded-xl border-2 p-3 text-right transition ${active ? "border-brand-600 bg-brand-50" : "border-stone-200 hover:border-brand-300"}`}
              >
                <span className="block text-sm font-bold">{m.label}</span>
                <span className="mt-1 block text-xs leading-5 text-stone-500">{m.hint}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
