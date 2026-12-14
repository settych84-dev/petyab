"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { browserPb, errorMessage } from "@/lib/pb-client";
import PhoneLogin from "./PhoneLogin";
import StepCategory from "./StepCategory";
import StepDetails from "./StepDetails";
import StepReview, { rewardNumber } from "./StepReview";
import Stepper from "./Stepper";
import { emptyDraft, type Draft, type Photo } from "./types";

const DRAFT_KEY = "petyab:new-ad-draft";

export default function Wizard() {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [showLogin, setShowLogin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [doneId, setDoneId] = useState("");

  // پیش‌نویس متن‌ها در مرورگر نگه داشته می‌شود تا با رفرش از بین نرود
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setDraft({ ...emptyDraft, ...JSON.parse(saved) });
    } catch {}
  }, []);
  useEffect(() => {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);

  const update = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      for (const k of Object.keys(patch)) delete next[k as keyof Draft];
      return next;
    });
  };

  const validateDetails = () => {
    const e: typeof errors = {};
    if (draft.title.trim().length < 5) e.title = "عنوان باید حداقل ۵ حرف باشد.";
    if (!draft.province) e.province = "استان را انتخاب کنید.";
    if (!draft.city.trim()) e.city = "شهر را بنویسید.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const canNext = step === 0 ? Boolean(draft.kind && draft.species) : true;

  const next = () => {
    if (step === 1 && !validateDetails()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setStep((s) => s + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const back = () => {
    setStep((s) => s - 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const publish = async () => {
    const pb = browserPb();
    if (!pb.authStore.isValid || !pb.authStore.record) {
      setShowLogin(true);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const user = pb.authStore.record;
      const ad = await pb.collection("ads").create({
        kind: draft.kind,
        species: draft.species,
        title: draft.title.trim(),
        breed: draft.breed.trim(),
        color: draft.color.trim(),
        gender: draft.gender,
        age: draft.age.trim(),
        province: draft.province,
        city: draft.city.trim(),
        area: draft.area.trim(),
        location: draft.lat !== null ? { lat: draft.lat, lon: draft.lon } : undefined,
        event_date: draft.event_date ? `${draft.event_date} 12:00:00.000Z` : "",
        reward: draft.kind === "lost" ? rewardNumber(draft.reward) : 0,
        description: draft.description.trim(),
        contact_phone: user.phone,
        photos: photos.map((p) => p.file),
        status: "pending",
        owner: user.id,
      });
      sessionStorage.removeItem(DRAFT_KEY);
      photos.forEach((p) => URL.revokeObjectURL(p.preview));
      setDoneId(ad.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setSubmitError(errorMessage(e, "ثبت آگهی انجام نشد. دوباره تلاش کنید."));
    } finally {
      setSubmitting(false);
    }
  };

  if (doneId) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <div className="text-6xl">✅</div>
        <h2 className="mt-3 text-2xl font-black">آگهی شما ثبت شد</h2>
        <p className="mt-2 text-stone-500">بعد از بررسی (معمولاً کمتر از چند ساعت) منتشر می‌شود.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white hover:bg-brand-700">صفحه اصلی</Link>
          <button
            onClick={() => { setDoneId(""); setDraft(emptyDraft); setPhotos([]); setStep(0); }}
            className="rounded-xl border border-stone-300 px-5 py-2.5 font-bold hover:bg-stone-50"
          >
            آگهی جدید
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Stepper current={step} />

      <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
        {step === 0 && <StepCategory draft={draft} update={update} />}
        {step === 1 && <StepDetails draft={draft} update={update} photos={photos} setPhotos={setPhotos} errors={errors} />}
        {step === 2 && <StepReview draft={draft} photos={photos} />}
      </div>

      {submitError && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{submitError}</p>}

      <div className="sticky bottom-0 mt-4 flex gap-3 border-t border-stone-200 bg-white/95 py-3 backdrop-blur sm:static sm:border-0 sm:bg-transparent">
        {step > 0 && (
          <button onClick={back} className="rounded-xl border border-stone-300 bg-white px-5 py-3 font-bold hover:bg-stone-50">
            قبلی
          </button>
        )}
        {step < 2 ? (
          <button
            onClick={next}
            disabled={!canNext}
            className="flex-1 rounded-xl bg-brand-600 py-3 font-bold text-white hover:bg-brand-700 disabled:opacity-40"
          >
            {step === 0 && !canNext ? "نوع آگهی و حیوان را انتخاب کنید" : "مرحله بعد"}
          </button>
        ) : (
          <button
            onClick={publish}
            disabled={submitting}
            className="flex-1 rounded-xl bg-brand-600 py-3 font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {submitting ? "در حال ثبت…" : "انتشار آگهی"}
          </button>
        )}
      </div>

      {showLogin && (
        <PhoneLogin
          onCancel={() => setShowLogin(false)}
          onDone={() => {
            setShowLogin(false);
            publish();
          }}
        />
      )}
    </div>
  );
}
