"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { inputCls } from "@/components/new-ad/StepDetails";
import { MESSAGE_SUBJECTS } from "@/lib/constants";
import { browserPb, errorMessage } from "@/lib/pb-client";
import { useAuth } from "@/lib/use-auth";

export default function ContactForm() {
  const { user } = useAuth();
  // از دکمه‌ی «گزارش این آگهی» با ?ad=شناسه می‌آید
  const params = useSearchParams();
  const adId = params.get("ad") ?? "";
  const adLink = /^[a-z0-9]{15}$/.test(adId) ? `/ads/${adId}` : "";
  // از لینک «سفارش تبلیغ» با ?topic=advertising می‌آید
  const topic = params.get("topic") === "advertising" ? "advertising" : "suggestion";
  const [form, setForm] = useState({ name: "", phone: "", subject: adLink ? "report" : topic, body: "", ad_link: adLink });
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const phone: string = String(form.phone || user?.phone || "");
    if (!/^0?9[\d۰-۹]{9}$/.test(phone.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))))) {
      setError("شماره موبایل را درست وارد کنید.");
      return;
    }
    if (form.body.trim().length < 5) {
      setError("متن پیام را بنویسید.");
      return;
    }
    setState("sending");
    try {
      await browserPb().collection("messages").create({ ...form, phone, body: form.body.trim() });
      setState("sent");
    } catch (err) {
      setError(errorMessage(err));
      setState("idle");
    }
  };

  if (state === "sent") {
    return (
      <div className="mt-6 rounded-2xl bg-brand-50 p-6 text-center text-brand-700">
        <div className="text-4xl">✉️</div>
        <p className="mt-2 font-bold">پیام شما رسید. ممنون!</p>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="mt-6 grid gap-4 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-2">
      <label className="block text-sm font-bold">
        نام (اختیاری)
        <input className={inputCls} value={form.name} maxLength={60} onChange={(e) => set("name", e.target.value)} />
      </label>
      <label className="block text-sm font-bold">
        شماره موبایل <span className="text-red-500">*</span>
        <input dir="ltr" inputMode="tel" className={inputCls} placeholder={user?.phone ?? "09121234567"} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
      </label>
      <label className="block text-sm font-bold sm:col-span-2">
        موضوع
        <select className={inputCls} value={form.subject} onChange={(e) => set("subject", e.target.value)}>
          {Object.entries(MESSAGE_SUBJECTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      {form.subject === "report" && (
        <label className="block text-sm font-bold sm:col-span-2">
          لینک آگهی (اختیاری)
          <input dir="ltr" className={inputCls} value={form.ad_link} maxLength={300} onChange={(e) => set("ad_link", e.target.value)} />
        </label>
      )}
      <label className="block text-sm font-bold sm:col-span-2">
        متن پیام <span className="text-red-500">*</span>
        <textarea rows={5} className={inputCls} value={form.body} maxLength={2000} onChange={(e) => set("body", e.target.value)} />
      </label>
      {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700 sm:col-span-2">{error}</p>}
      <button disabled={state === "sending"} className="rounded-xl bg-brand-600 py-3 font-bold text-white hover:bg-brand-700 disabled:opacity-50 sm:col-span-2">
        {state === "sending" ? "در حال ارسال…" : "ارسال پیام"}
      </button>
    </form>
  );
}
