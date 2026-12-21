"use client";

import { useCallback, useEffect, useState } from "react";
import { faDigits, timeAgo } from "@/lib/format";
import { browserPb, errorMessage } from "@/lib/pb-client";
import type { ChatMessage, Conversation } from "@/lib/types";

/** گفتگوهایی که کاربران گزارش کرده‌اند (مدیر فقط همین‌ها را می‌بیند) */
export default function ReportedChats({ onBan }: { onBan: () => void }) {
  const [items, setItems] = useState<(Conversation & { reported_by: string })[] | null>(null);
  const [openId, setOpenId] = useState("");
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    browserPb().collection("conversations")
      .getFullList<Conversation & { reported_by: string }>({ filter: "reported = true", sort: "-updated", expand: "owner,starter", requestKey: null })
      .then(setItems).catch(() => setItems([]));
  }, []);
  useEffect(load, [load]);

  const show = async (id: string) => {
    if (openId === id) return setOpenId("");
    setOpenId(id);
    const pb = browserPb();
    setMsgs(await pb.collection("chat_messages").getFullList<ChatMessage>({ filter: pb.filter("conversation = {:id}", { id }), sort: "created" }).catch(() => []));
  };
  const dismiss = async (id: string) => {
    await browserPb().send(`/api/admin/chats/${id}/dismiss`, { method: "POST" }).catch(() => {});
    setOpenId("");
    load();
  };
  const ban = async (userId: string) => {
    setErr("");
    try {
      await browserPb().send(`/api/admin/users/${userId}/ban`, { method: "POST", body: { banned: true } });
      onBan();
      load();
    } catch (e) {
      setErr(errorMessage(e));
    }
  };

  return (
    <section className="mt-10 rounded-2xl border border-stone-200 bg-white p-4">
      <h2 className="font-black">🚩 چت‌های گزارش‌شده</h2>
      <p className="mt-1 text-xs text-stone-500">برای حفظ حریم خصوصی، مدیر فقط گفتگوهایی را می‌بیند که یکی از دو طرف گزارش کرده باشد.</p>
      {err && <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      {items && items.length === 0 && <p className="mt-3 text-sm text-stone-500">گزارشی نیست.</p>}
      <ul className="mt-3 space-y-3">
        {items?.map((c) => {
          const owner = c.expand?.owner;
          const starter = c.expand?.starter;
          const reporter = c.reported_by === c.owner ? "صاحب آگهی" : "پیام‌دهنده";
          return (
            <li key={c.id} className="rounded-xl border border-stone-200 p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <b>{c.ad_title || "آگهی حذف‌شده"}</b>
                <span className="text-xs text-stone-500">گزارش از طرف {reporter} · {timeAgo(c.last_message_at || c.created)}</span>
              </div>
              <p className="mt-1 text-xs text-stone-600">
                صاحب آگهی: <span dir="ltr">{faDigits(owner?.phone ?? "")}</span> · پیام‌دهنده: <span dir="ltr">{faDigits(starter?.phone ?? "")}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                <button onClick={() => show(c.id)} className="rounded-lg border border-stone-300 px-2 py-1 hover:bg-stone-50">{openId === c.id ? "بستن" : "دیدن گفتگو"}</button>
                {starter && <button onClick={() => ban(starter.id)} className="rounded-lg border border-red-200 px-2 py-1 text-red-600 hover:bg-red-50">🚫 مسدود کردن پیام‌دهنده</button>}
                {owner && <button onClick={() => ban(owner.id)} className="rounded-lg border border-red-200 px-2 py-1 text-red-600 hover:bg-red-50">🚫 مسدود کردن صاحب آگهی</button>}
                <button onClick={() => dismiss(c.id)} className="rounded-lg border border-stone-300 px-2 py-1 hover:bg-stone-50">✓ بررسی شد، مشکلی نیست</button>
              </div>
              {openId === c.id && (
                <div className="mt-3 max-h-80 space-y-1.5 overflow-y-auto rounded-lg bg-stone-50 p-3">
                  {msgs.map((m) => (
                    <p key={m.id} className="leading-6">
                      <b className={m.sender === c.owner ? "text-brand-700" : "text-amber-700"}>{m.sender === c.owner ? "صاحب آگهی" : "پیام‌دهنده"}:</b>{" "}
                      <span className="whitespace-pre-line">{m.text}</span>
                    </p>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
