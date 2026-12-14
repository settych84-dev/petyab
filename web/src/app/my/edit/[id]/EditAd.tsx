"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import Wizard from "@/components/new-ad/Wizard";
import { browserPb } from "@/lib/pb-client";
import type { Ad } from "@/lib/types";
import { useAuth } from "@/lib/use-auth";

export default function EditAd({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, ready } = useAuth();
  const [ad, setAd] = useState<Ad | null | "missing">(null);

  useEffect(() => {
    if (!user) return;
    browserPb()
      .collection("ads")
      .getOne<Ad>(id)
      .then((a) => setAd(a.owner === user.id ? a : "missing"))
      .catch(() => setAd("missing"));
  }, [id, user]);

  if (!ready) return null;
  if (!user) return <p>برای ویرایش، اول از <Link href="/my" className="text-brand-700 underline">حساب من</Link> وارد شوید.</p>;
  if (ad === "missing") return <p className="text-stone-500">این آگهی پیدا نشد.</p>;
  if (!ad) return <div className="h-96 animate-pulse rounded-2xl bg-stone-100" />;
  return (
    <>
      <p className="mb-6 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
        بعد از ذخیره، آگهی دوباره بررسی می‌شود و تا تأیید، در سایت نمایش داده نمی‌شود.
      </p>
      <Wizard editAd={ad} />
    </>
  );
}
