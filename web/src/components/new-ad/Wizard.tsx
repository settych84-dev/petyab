"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { OwnerSafetyNote } from "@/components/SafetyTips";
import { KIND_LABELS, SPECIES_LABELS } from "@/lib/constants";
import { fileUrl } from "@/lib/pb";
import { browserPb, errorMessage } from "@/lib/pb-client";
import type { Ad } from "@/lib/types";
import PhoneLogin from "./PhoneLogin";
import StepCategory from "./StepCategory";
import StepDetails from "./StepDetails";
import StepReview, { rewardNumber } from "./StepReview";
import Stepper from "./Stepper";
import { eventDateError, hasContactInfo, isCityName, letterCount, MAX_REWARD } from "@/lib/validate";
import { emptyDraft, type Draft, type Photo } from "./types";

const DRAFT_KEY = "petyab:new-ad-draft";

function draftFromAd(ad: Ad): Draft {
  return {
    kind: ad.kind, species: ad.species, title: ad.title, pet_name: ad.pet_name ?? "", breed: ad.breed, color: ad.color,
    gender: ad.gender, age: ad.age, province: ad.province, city: ad.city, area: ad.area,
    lat: ad.location?.lat || null, lon: ad.location?.lon || null,
    event_date: ad.event_date ? ad.event_date.slice(0, 10) : "",
    reward: ad.reward ? String(ad.reward) : "", description: ad.description,
    contact_method: ad.contact_method || "both",
  };
}

/** فرم سه‌مرحله‌ای ثبت آگهی؛ اگر editAd داده شود، همان آگهی ویرایش می‌شود */
export default function Wizard({ editAd }: { editAd?: Ad }) {
  const editing = Boolean(editAd);
  const [step, setStep] = useState(editing ? 1 : 0);
  const [draft, setDraft] = useState<Draft>(editAd ? draftFromAd(editAd) : emptyDraft);
  const [photos, setPhotos] = useState<Photo[]>(
    editAd ? editAd.photos.map((name) => ({ id: name, existing: name, preview: fileUrl(editAd, name, "400x300") })) : [],
  );
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [showLogin, setShowLogin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [doneId, setDoneId] = useState("");
  // آگهی فعال مشابهی که کاربر از قبل دارد (همان نوع و همان حیوان)
  const [similar, setSimilar] = useState<Ad | null>(null);
  const [similarOk, setSimilarOk] = useState(false);

  // پیش‌نویس متن‌ها در مرورگر نگه داشته می‌شود تا با رفرش از بین نرود
  useEffect(() => {
    if (editing) return;
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setDraft({ ...emptyDraft, ...JSON.parse(saved) });
    } catch {}
  }, [editing]);
  useEffect(() => {
    if (!editing) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft, editing]);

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
    if (draft.title.trim().length < 5 || letterCount(draft.title) < 3) e.title = "عنوان باید حداقل ۵ حرف و یک جمله‌ی واقعی باشد.";
    if (!draft.province) e.province = "استان را انتخاب کنید.";
    if (!draft.city.trim()) e.city = "شهر را از فهرست انتخاب کنید.";
    else if (!isCityName(draft.city)) e.city = "اسم شهر را درست بنویسید (فقط حروف، بدون عدد).";
    if (draft.kind === "lost" && draft.pet_name.trim() && letterCount(draft.pet_name) < 2) e.pet_name = "اسم حیوان را درست بنویسید.";
    const dateErr = eventDateError(draft.event_date);
    if (dateErr) e.event_date = dateErr;
    if (draft.kind === "lost" && rewardNumber(draft.reward) > MAX_REWARD) e.reward = "مبلغ مژدگانی خیلی زیاد است.";
    const textFields: [keyof Draft, string][] = [["title", "عنوان"], ["pet_name", "اسم حیوان"], ["breed", "نژاد"], ["color", "رنگ"], ["age", "سن"], ["area", "محله"], ["description", "توضیحات"]];
    for (const [k, label] of textFields) {
      if (!e[k] && hasContactInfo(String(draft[k] ?? ""))) {
        e[k] = `در «${label}» شماره تلفن یا لینک ننویسید. راه تماس را پایین همین صفحه انتخاب کنید.`;
      }
    }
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

  const publish = async (skipSimilar = similarOk) => {
    const pb = browserPb();
    if (!pb.authStore.isValid || !pb.authStore.record) {
      setShowLogin(true);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const user = pb.authStore.record;
      if (!editing && !skipSimilar) {
        const found = await pb.collection("ads").getList<Ad>(1, 1, {
          filter: pb.filter(
            "owner = {:o} && kind = {:k} && species = {:s} && (status = 'pending' || (status = 'approved' && expires_at > @now))",
            { o: user.id, k: draft.kind, s: draft.species },
          ),
          sort: "-created",
        });
        if (found.items.length) {
          setSimilar(found.items[0]);
          return;
        }
      }
      const fields = {
        kind: draft.kind,
        species: draft.species,
        title: draft.title.trim(),
        pet_name: draft.kind === "lost" ? draft.pet_name.trim() : "",
        breed: draft.breed.trim(),
        color: draft.color.trim(),
        gender: draft.gender,
        age: draft.age.trim(),
        province: draft.province,
        city: draft.city.trim(),
        area: draft.area.trim(),
        location: draft.lat !== null ? { lat: draft.lat, lon: draft.lon } : { lat: 0, lon: 0 },
        event_date: draft.event_date ? `${draft.event_date} 12:00:00.000Z` : "",
        reward: draft.kind === "lost" ? rewardNumber(draft.reward) : 0,
        description: draft.description.trim(),
        contact_method: draft.contact_method || "both",
      };
      const newFiles = photos.filter((p) => p.file).map((p) => p.file!);
      let ad;
      if (editAd) {
        const kept = new Set(photos.filter((p) => p.existing).map((p) => p.existing));
        ad = await pb.collection("ads").update(editAd.id, {
          ...fields,
          "photos-": editAd.photos.filter((n) => !kept.has(n)),
          "photos+": newFiles,
        });
      } else {
        ad = await pb.collection("ads").create({
          ...fields,
          photos: newFiles,
          status: "pending",
          owner: user.id,
        });
      }
      if (!editing) sessionStorage.removeItem(DRAFT_KEY);
      photos.forEach((p) => p.file && URL.revokeObjectURL(p.preview));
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
        <h2 className="mt-3 text-2xl font-black">{editing ? "تغییرات ذخیره شد" : "آگهی شما ثبت شد"}</h2>
        <p className="mt-2 text-stone-500">بعد از بررسی (معمولاً کمتر از چند ساعت) منتشر می‌شود.</p>
        {!editing && draft.kind && (
          <div className="mx-auto mt-5 max-w-lg">
            <OwnerSafetyNote kind={draft.kind} />
          </div>
        )}
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/my" className="rounded-xl border border-stone-300 px-5 py-2.5 font-bold hover:bg-stone-50">آگهی‌های من</Link>
          <Link href="/" className="rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white hover:bg-brand-700">صفحه اصلی</Link>
          {!editing && (
            <button
              onClick={() => { setDoneId(""); setDraft(emptyDraft); setPhotos([]); setStep(0); setSimilarOk(false); }}
              className="rounded-xl border border-stone-300 px-5 py-2.5 font-bold hover:bg-stone-50"
            >
              آگهی جدید
            </button>
          )}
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

      {similar && (
        <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
          <p className="font-bold">شما یک آگهی فعال مشابه دارید</p>
          <p className="mt-1">
            آگهی «{similar.title}» ({KIND_LABELS[similar.kind]}، {SPECIES_LABELS[similar.species]}) هنوز فعال است. اگر درباره‌ی
            همان حیوان است، به‌جای آگهی جدید، همان را ویرایش یا تمدید کنید. آگهی تکراری رد می‌شود.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={`/my/edit/${similar.id}`} className="rounded-xl bg-brand-600 px-4 py-2 font-bold text-white hover:bg-brand-700">
              ویرایش آگهی قبلی
            </Link>
            <button
              onClick={() => { setSimilar(null); setSimilarOk(true); publish(true); }}
              className="rounded-xl border border-amber-400 bg-white px-4 py-2 font-bold hover:bg-amber-100"
            >
              حیوان دیگری است، آگهی جدید منتشر شود
            </button>
          </div>
        </div>
      )}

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
            onClick={() => publish()}
            disabled={submitting || Boolean(similar)}
            className="flex-1 rounded-xl bg-brand-600 py-3 font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {submitting ? "در حال ثبت…" : editing ? "ذخیره و ارسال برای بررسی" : "انتشار آگهی"}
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
