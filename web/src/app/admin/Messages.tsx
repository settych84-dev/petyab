"use client";

import { useCallback, useEffect, useState } from "react";
import { MESSAGE_SUBJECTS } from "@/lib/constants";
import { faDigits, timeAgo } from "@/lib/format";
import { browserPb } from "@/lib/pb-client";

interface Msg { id: string; name: string; phone: string; subject: string; body: string; ad_link: string; read: boolean; created: string }

/** پیام‌های فرم «تماس با ما» */
export default function Messages() {
  const [items, setItems] = useState<Msg[] | null>(null);

  const load = useCallback(async () => {
    const res = await browserPb().collection("messages").getList<Msg>(1, 30, { sort: "read,-created" });
    setItems(res.items);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load().catch(() => setItems([]));
  }, [load]);

  const markRead = async (m: Msg) => {
    await browserPb().collection("messages").update(m.id, { read: !m.read });
    load();
  };
  const remove = async (m: Msg) => {
    await browserPb().collection("messages").delete(m.id);
    load();
  };

  const unread = items?.filter((m) => !m.read).length ?? 0;

  return (
    <section className="mt-10 rounded-2xl border border-stone-200 bg-white p-4">
      <h2 className="font-black">
        پیام‌های «تماس با ما»
        {unread > 0 && <span className="mr-2 rounded-full bg-amber-500 px-2 text-xs text-white">{faDigits(unread)} خوانده‌نشده</span>}
      </h2>
      {items === null ? (
        <div className="mt-3 h-24 animate-pulse rounded-xl bg-stone-100" />
      ) : items.length === 0 ? (
        <p className="mt-3 text-sm text-stone-500">پیامی نیست.</p>
      ) : (
        <ul className="mt-3 divide-y divide-stone-100">
          {items.map((m) => (
            <li key={m.id} className={`py-3 ${m.read ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                {!m.read && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                <b className="text-stone-800">{MESSAGE_SUBJECTS[m.subject] ?? m.subject}</b>
                <span>{m.name || "بی‌نام"}</span>
                <a href={`tel:${m.phone}`} dir="ltr" className="text-brand-700">{faDigits(m.phone)}</a>
                <span>{timeAgo(m.created)}</span>
              </div>
              <p className="mt-1 whitespace-pre-line text-sm leading-7">{m.body}</p>
              {m.ad_link && <a href={m.ad_link} target="_blank" rel="noreferrer" dir="ltr" className="text-xs text-brand-700 underline">{m.ad_link}</a>}
              <div className="mt-2 flex gap-3 text-xs">
                <button onClick={() => markRead(m)} className="text-stone-500 hover:underline">{m.read ? "علامت خوانده‌نشده" : "✓ خوانده شد"}</button>
                <button onClick={() => remove(m)} className="text-red-600 hover:underline">حذف</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
