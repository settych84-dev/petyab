"use client";

import { useEffect, useState } from "react";
import { browserPb, errorMessage } from "@/lib/pb-client";
import { faDigits } from "@/lib/format";
import { inputCls } from "./StepDetails";

/** پنجره ورود با موبایل: ۱) گرفتن شماره ۲) وارد کردن کد پیامکی */
export default function PhoneLogin({
  onDone,
  onCancel,
  description = "برای انتشار آگهی، شماره موبایلتان را تأیید کنید. این شماره برای تماس در آگهی نمایش داده می‌شود.",
}: {
  onDone: () => void;
  onCancel: () => void;
  description?: string;
}) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"phone" | "code">("phone");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [devCode, setDevCode] = useState("");
  const [resendIn, setResendIn] = useState(0);
  // روش ورود را سرور تعیین می‌کند: کد پیامکی یا رمز عبور
  const [mode, setMode] = useState<"otp" | "password" | "">("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [needConfirm, setNeedConfirm] = useState(false);

  useEffect(() => {
    browserPb()
      .send("/api/auth-mode", { method: "GET", requestKey: null })
      .then((r) => setMode(r.mode === "password" ? "password" : "otp"))
      .catch(() => setMode("otp"));
  }, []);

  const passwordLogin = async () => {
    setError("");
    if (needConfirm && password !== confirm) {
      setError("رمز و تکرار آن یکی نیستند.");
      return;
    }
    setLoading(true);
    try {
      const pb = browserPb();
      const res = await pb.send("/api/phone/password", {
        method: "POST",
        body: { phone, password, confirm: needConfirm ? confirm : "" },
      });
      if (res.need_confirm) {
        setNeedConfirm(true);
        return;
      }
      pb.authStore.save(res.token, res.record);
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const requestCode = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await browserPb().send("/api/phone/request-otp", { method: "POST", body: { phone } });
      setDevCode(res.dev_code ?? "");
      setStage("code");
      setResendIn(60);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const verify = async () => {
    setError("");
    setLoading(true);
    try {
      const pb = browserPb();
      const res = await pb.send("/api/phone/verify", { method: "POST", body: { phone, code } });
      pb.authStore.save(res.token, res.record);
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onCancel}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-black">ورود با شماره موبایل</h2>
        <p className="mt-1 text-sm text-stone-500">{description}</p>

        {mode === "" ? (
          <p className="mt-5 text-center text-sm text-stone-400">…</p>
        ) : mode === "password" ? (
          <form onSubmit={(e) => { e.preventDefault(); passwordLogin(); }} className="mt-5 space-y-3">
            <input
              dir="ltr"
              inputMode="tel"
              autoFocus
              autoComplete="username"
              placeholder="09121234567"
              aria-label="شماره موبایل"
              className={`${inputCls} text-center text-lg tracking-widest`}
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setNeedConfirm(false); setConfirm(""); }}
            />
            <input
              type="password"
              dir="ltr"
              autoComplete={needConfirm ? "new-password" : "current-password"}
              placeholder="رمز عبور (حداقل ۸ حرف یا عدد)"
              aria-label="رمز عبور"
              className={`${inputCls} text-center`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {needConfirm && (
              <>
                <p className="rounded-lg bg-brand-50 p-2 text-xs text-brand-700">
                  این شماره تازه است و برایش حساب ساخته می‌شود. رمز را یک بار دیگر بنویسید و آن را جایی یادداشت کنید.
                </p>
                <input
                  type="password"
                  dir="ltr"
                  autoFocus
                  autoComplete="new-password"
                  placeholder="تکرار رمز عبور"
                  aria-label="تکرار رمز عبور"
                  className={`${inputCls} text-center`}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </>
            )}
            <p className="text-xs text-stone-500">
              بار اول، با هر رمزی که اینجا بنویسید حسابتان ساخته می‌شود. ورود به معنی پذیرش{" "}
              <a href="/rules" target="_blank" className="text-brand-700 underline">قوانین</a> و{" "}
              <a href="/privacy" target="_blank" className="text-brand-700 underline">حریم خصوصی</a> سایت است.
            </p>
            <button
              disabled={loading || phone.length < 10 || password.length < 8 || (needConfirm && confirm.length < 8)}
              className="w-full rounded-xl bg-brand-600 py-3 font-bold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {loading ? "در حال بررسی…" : needConfirm ? "ساخت حساب و ورود" : "ورود / ثبت‌نام"}
            </button>
          </form>
        ) : stage === "phone" ? (
          <form onSubmit={(e) => { e.preventDefault(); requestCode(); }} className="mt-5">
            <input
              dir="ltr"
              inputMode="tel"
              autoFocus
              placeholder="09121234567"
              className={`${inputCls} text-center text-lg tracking-widest`}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <p className="mt-3 text-xs text-stone-500">
              ورود به معنی پذیرش <a href="/rules" target="_blank" className="text-brand-700 underline">قوانین</a> و{" "}
              <a href="/privacy" target="_blank" className="text-brand-700 underline">حریم خصوصی</a> سایت است.
            </p>
            <button disabled={loading || phone.length < 10} className="mt-3 w-full rounded-xl bg-brand-600 py-3 font-bold text-white hover:bg-brand-700 disabled:opacity-50">
              {loading ? "در حال ارسال…" : "دریافت کد تأیید"}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); verify(); }} className="mt-5">
            <p className="text-sm">
              کد ارسال‌شده به <b dir="ltr">{faDigits(phone)}</b> را وارد کنید.{" "}
              <button type="button" className="text-brand-700 hover:underline" onClick={() => { setStage("phone"); setCode(""); }}>
                ویرایش شماره
              </button>
            </p>
            {devCode && (
              <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
                حالت آزمایشی (پیامک واقعی فرستاده نشد). کد: <b dir="ltr">{devCode}</b>
              </p>
            )}
            <input
              dir="ltr"
              inputMode="numeric"
              autoFocus
              autoComplete="one-time-code"
              maxLength={5}
              className={`${inputCls} mt-3 text-center text-2xl tracking-[0.5em]`}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button disabled={loading || code.length < 5} className="mt-4 w-full rounded-xl bg-brand-600 py-3 font-bold text-white hover:bg-brand-700 disabled:opacity-50">
              {loading ? "در حال بررسی…" : "تأیید و ادامه"}
            </button>
            <button
              type="button"
              disabled={resendIn > 0 || loading}
              onClick={requestCode}
              className="mt-2 w-full text-sm text-stone-500 hover:underline disabled:no-underline disabled:opacity-60"
            >
              {resendIn > 0 ? `ارسال دوباره کد تا ${faDigits(resendIn)} ثانیه دیگر` : "ارسال دوباره کد"}
            </button>
          </form>
        )}

        {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <button type="button" onClick={onCancel} className="mt-3 w-full text-sm text-stone-400 hover:underline">انصراف</button>
      </div>
    </div>
  );
}
