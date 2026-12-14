"use client";

import { useState } from "react";
import { faDigits } from "@/lib/format";
import { PB_URL } from "@/lib/pb";
import { browserPb } from "@/lib/pb-client";
import { SCAM_TIPS } from "./SafetyTips";

/** شماره تماس فقط بعد از خواندن هشدار نمایش داده می‌شود (و ربات‌ها آن را در صفحه نمی‌بینند) */
export default function PhoneReveal({ adId, hasReward }: { adId: string; hasReward: boolean }) {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reveal = async () => {
    setLoading(true);
    setError("");
    try {
      const token = browserPb().authStore.token;
      const res = await fetch(`${PB_URL}/api/ads/${adId}/phone`, {
        headers: token ? { Authorization: token } : {},
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "دریافت شماره انجام نشد.");
      setPhone(data.phone);
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "دریافت شماره انجام نشد.");
    } finally {
      setLoading(false);
    }
  };

  if (phone) {
    return (
      <a href={`tel:${phone}`} className="mt-6 block rounded-xl bg-brand-600 py-3 text-center font-bold text-white hover:bg-brand-700">
        📞 تماس: <span dir="ltr">{faDigits(phone)}</span>
      </a>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="mt-6 block w-full rounded-xl bg-brand-600 py-3 text-center font-bold text-white hover:bg-brand-700"
      >
        📞 نمایش شماره تماس
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <p className="text-lg font-black">⚠️ قبل از تماس بخوانید</p>
            <ul className="mt-3 list-disc space-y-1.5 pr-5 text-sm leading-7 text-stone-700">
              {SCAM_TIPS.filter((t) => hasReward || !t.startsWith("مژدگانی")).map((t) => <li key={t}>{t}</li>)}
            </ul>
            {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
            <div className="mt-5 flex gap-3">
              <button onClick={() => setOpen(false)} className="rounded-xl border border-stone-300 px-4 py-2.5 font-bold hover:bg-stone-50">
                انصراف
              </button>
              <button onClick={reveal} disabled={loading} className="flex-1 rounded-xl bg-brand-600 py-2.5 font-bold text-white hover:bg-brand-700 disabled:opacity-50">
                {loading ? "…" : "متوجه شدم، شماره را نشان بده"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
