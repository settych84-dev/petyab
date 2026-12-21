"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PhoneLogin from "@/components/new-ad/PhoneLogin";
import { faDigits, timeAgo } from "@/lib/format";
import { browserPb } from "@/lib/pb-client";
import type { Conversation } from "@/lib/types";
import { useAuth } from "@/lib/use-auth";

/** فهرست گفتگوهای کاربر؛ تازه‌ترین بالا */
export default function Inbox() {
  const { user, ready } = useAuth();
  const [items, setItems] = useState<Conversation[] | null>(null);

  useEffect(() => {
    if (!user) return;
    const pb = browserPb();
    let alive = true;
    const load = () =>
      pb
        .collection("conversations")
        .getFullList<Conversation>({
          filter: pb.filter("(owner = {:me} || starter = {:me}) && last_message != ''", { me: user.id }),
          sort: "-last_message_at",
          requestKey: null,
        })
        .then((r) => alive && setItems(r))
        .catch(() => alive && setItems([]));
    load();
    let unsub: (() => void) | undefined;
    pb.collection("conversations")
      .subscribe("*", load)
      .then((u) => {
        if (alive) unsub = u;
        else void u();
      })
      .catch(() => {});
    return () => {
      alive = false;
      unsub?.();
    };
  }, [user]);

  if (!ready) return null;
  if (!user) {
    return <PhoneLogin description="برای دیدن پیام‌هایتان، با شماره موبایل وارد شوید." onDone={() => {}} onCancel={() => history.back()} />;
  }
  if (!items) return <div className="h-40 animate-pulse rounded-2xl bg-stone-100" />;
  if (!items.length) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-stone-500">
        <p>هنوز پیامی ندارید.</p>
        <p className="mt-2 text-sm">وقتی کسی درباره‌ی آگهی‌تان پیام بدهد، یا شما در صفحه‌ی یک آگهی «چت با صاحب آگهی» را بزنید، گفتگو اینجا نمایش داده می‌شود.</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white">
      {items.map((c) => {
        const mine = c.owner === user.id;
        const unread = mine ? c.owner_unread : c.starter_unread;
        return (
          <li key={c.id}>
            <Link href={`/messages/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-stone-50">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2">
                  <span className={`truncate ${unread ? "font-black" : "font-bold"}`}>{c.ad_title || "آگهی حذف‌شده"}</span>
                  {c.blocked_by && <span className="shrink-0 rounded bg-stone-100 px-1.5 text-xs text-stone-500">مسدود</span>}
                </p>
                <p className="mt-0.5 text-xs text-brand-700">{mine ? "پیام درباره‌ی آگهی شما" : "گفتگو با صاحب آگهی"}</p>
                <p className={`mt-1 truncate text-sm ${unread ? "text-stone-800" : "text-stone-500"}`}>{c.last_message}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-xs text-stone-400">{timeAgo(c.last_message_at)}</span>
                {unread > 0 && (
                  <span className="min-w-6 rounded-full bg-red-500 px-1.5 text-center text-xs font-bold leading-6 text-white">{faDigits(unread)}</span>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
