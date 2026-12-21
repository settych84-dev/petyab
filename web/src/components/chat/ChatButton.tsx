"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import PhoneLogin from "@/components/new-ad/PhoneLogin";
import { browserPb, errorMessage } from "@/lib/pb-client";
import { useAuth } from "@/lib/use-auth";

/** شروع چت با صاحب آگهی؛ اگر کاربر وارد نشده باشد، اول با موبایل وارد می‌شود */
export default function ChatButton({ adId, ownerId, primary }: { adId: string; ownerId: string; primary: boolean }) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (ready && user?.id === ownerId) return null;

  const start = async () => {
    const pb = browserPb();
    if (!pb.authStore.isValid) {
      setShowLogin(true);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await pb.send<{ id: string }>("/api/chat/start", { method: "POST", body: { ad: adId } });
      router.push(`/messages/${res.id}`);
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={start}
        disabled={loading}
        className={`mt-3 block w-full rounded-xl py-3 text-center font-bold disabled:opacity-50 ${
          primary ? "bg-brand-600 text-white hover:bg-brand-700" : "border-2 border-brand-600 text-brand-700 hover:bg-brand-50"
        }`}
      >
        {loading ? "…" : "💬 چت با صاحب آگهی"}
      </button>
      {error && <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {showLogin && (
        <PhoneLogin
          description="برای فرستادن پیام، شماره‌ی خودتان را تأیید کنید. شماره‌ی شما به صاحب آگهی نشان داده نمی‌شود."
          onCancel={() => setShowLogin(false)}
          onDone={() => {
            setShowLogin(false);
            start();
          }}
        />
      )}
    </>
  );
}
