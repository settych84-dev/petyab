"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useRef, useState } from "react";
import PhoneLogin from "@/components/new-ad/PhoneLogin";
import { faDigits } from "@/lib/format";
import { browserPb, errorMessage } from "@/lib/pb-client";
import type { ChatMessage, Conversation } from "@/lib/types";
import { useAuth } from "@/lib/use-auth";

const MAX_LEN = 1000;
const clock = (iso: string) =>
  new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso.replace(" ", "T")));
const day = (iso: string) =>
  new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long", day: "numeric", month: "long" }).format(new Date(iso.replace(" ", "T")));

export default function ChatRoom({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, ready } = useAuth();
  const [conv, setConv] = useState<Conversation | null | "missing">(null);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"" | "block" | "report">("");
  const [notice, setNotice] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  const markRead = useCallback(() => {
    browserPb().send(`/api/chat/${id}/read`, { method: "POST", requestKey: null }).catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!user) return;
    const pb = browserPb();
    let alive = true;
    const unsubs: (() => void)[] = [];
    pb.collection("conversations")
      .getOne<Conversation>(id, { requestKey: null })
      .then((c) => alive && setConv(c))
      .catch(() => alive && setConv("missing"));
    pb.collection("chat_messages")
      .getFullList<ChatMessage>({ filter: pb.filter("conversation = {:id}", { id }), sort: "created", requestKey: null })
      .then((m) => {
        if (!alive) return;
        setMsgs(m);
        markRead();
      })
      .catch(() => {});
    // پیام‌های تازه بدون رفرش صفحه
    pb.collection("chat_messages")
      .subscribe("*", (e) => {
        if (e.action !== "create" || e.record.conversation !== id) return;
        setMsgs((list) => (list.some((x) => x.id === e.record.id) ? list : [...list, e.record as unknown as ChatMessage]));
        if (e.record.sender !== user.id) markRead();
      }, { filter: pb.filter("conversation = {:id}", { id }) })
      .then((u) => {
        if (alive) unsubs.push(u);
        else void u();
      })
      .catch(() => {});
    pb.collection("conversations")
      .subscribe(id, (e) => alive && setConv(e.record as unknown as Conversation))
      .then((u) => {
        if (alive) unsubs.push(u);
        else void u();
      })
      .catch(() => {});
    return () => {
      alive = false;
      unsubs.forEach((u) => u());
    };
  }, [id, user, markRead]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [msgs.length]);

  if (!ready) return null;
  if (!user) return <PhoneLogin description="برای دیدن این گفتگو، با شماره موبایل وارد شوید." onDone={() => {}} onCancel={() => history.back()} />;
  if (conv === "missing") {
    return (
      <p className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-stone-500">
        این گفتگو پیدا نشد. ممکن است بیش از یک ماه از آخرین پیامش گذشته باشد و پاک شده باشد.{" "}
        <Link href="/messages" className="text-brand-700 underline">پیام‌های من</Link>
      </p>
    );
  }
  if (!conv) return <div className="h-96 animate-pulse rounded-2xl bg-stone-100" />;

  const isOwner = conv.owner === user.id;
  const isParty = isOwner || conv.starter === user.id;
  const blockedByMe = conv.blocked_by === user.id;
  const blocked = Boolean(conv.blocked_by);

  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    setError("");
    try {
      const m = await browserPb().send<ChatMessage>(`/api/chat/${id}/send`, { method: "POST", body: { text: t } });
      setMsgs((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));
      setText("");
    } catch (e) {
      setError(errorMessage(e, "پیام فرستاده نشد. دوباره تلاش کنید."));
    } finally {
      setSending(false);
    }
  };

  const act = async (what: "block" | "unblock" | "report") => {
    setConfirm("");
    setError("");
    try {
      const pb = browserPb();
      if (what === "report") {
        await pb.send(`/api/chat/${id}/report`, { method: "POST" });
        setNotice("گزارش شما برای مدیر سایت فرستاده شد. مدیر فقط همین گفتگو را بررسی می‌کند.");
      } else {
        const c = await pb.send<Conversation>(`/api/chat/${id}/block`, { method: "POST", body: { blocked: what === "block" } });
        setConv(c);
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white">
      {/* سربرگ */}
      <div className="flex items-center gap-3 border-b border-stone-100 p-4">
        <Link href="/messages" className="text-xl text-stone-400 hover:text-stone-700" aria-label="بازگشت">→</Link>
        <div className="min-w-0 flex-1">
          {conv.ad ? (
            <Link href={`/ads/${conv.ad}`} className="block truncate font-black hover:underline">{conv.ad_title}</Link>
          ) : (
            <p className="truncate font-black">{conv.ad_title || "آگهی"} <span className="text-xs font-normal text-stone-400">(آگهی حذف شده)</span></p>
          )}
          <p className="text-xs text-brand-700">{isOwner ? "کسی درباره‌ی آگهی شما پیام داده" : "گفتگو با صاحب آگهی"}</p>
        </div>
        {isParty && (
          <div className="flex shrink-0 gap-1 text-xs">
            {blockedByMe ? (
              <button onClick={() => act("unblock")} className="rounded-lg border border-stone-200 px-2 py-1.5 hover:bg-stone-50">رفع مسدودی</button>
            ) : (
              !blocked && <button onClick={() => setConfirm("block")} className="rounded-lg border border-stone-200 px-2 py-1.5 hover:bg-stone-50">⛔ مسدود</button>
            )}
            <button onClick={() => setConfirm("report")} className="rounded-lg border border-red-200 px-2 py-1.5 text-red-600 hover:bg-red-50">🚩 گزارش</button>
          </div>
        )}
      </div>

      {confirm && (
        <div className="border-b border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p>
            {confirm === "block"
              ? "با مسدود کردن، دیگر هیچ‌کدام از شما نمی‌توانید در این گفتگو پیام بفرستید. بعداً می‌توانید رفع مسدودی کنید."
              : "با گزارش، مدیر سایت متن همین گفتگو را می‌بیند تا بررسی کند. اگر طرف مقابل از شما پول خواسته یا مزاحمت ایجاد کرده، گزارش بدهید."}
          </p>
          <div className="mt-2 flex gap-2">
            <button onClick={() => act(confirm)} className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700">
              {confirm === "block" ? "مسدود کن" : "گزارش بده"}
            </button>
            <button onClick={() => setConfirm("")} className="rounded-lg border border-amber-300 px-3 py-1.5 hover:bg-amber-100">انصراف</button>
          </div>
        </div>
      )}
      {notice && <p className="border-b border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      <p className="bg-amber-50/60 px-4 py-2 text-xs leading-6 text-amber-900">
        ⚠️ هرگز قبل از دیدن حضوری حیوان پول واریز نکنید. مژدگانی فقط بعد از تحویل حیوان پرداخت می‌شود. کد پیامکی یا اطلاعات کارت بانکی‌تان را به کسی ندهید.
      </p>

      {/* پیام‌ها */}
      <div className="h-[55vh] space-y-2 overflow-y-auto bg-stone-50 p-4">
        {msgs.length === 0 && (
          <p className="mt-10 text-center text-sm text-stone-500">
            {isOwner ? "هنوز پیامی نیامده." : "اولین پیامتان را بنویسید؛ مثلاً کجا و کی حیوان را دیده‌اید. شماره‌ی شما به صاحب آگهی نشان داده نمی‌شود."}
          </p>
        )}
        {msgs.map((m, i) => {
          const mine = m.sender === user.id;
          const d = day(m.created);
          const showDay = i === 0 || d !== day(msgs[i - 1].created);
          return (
            <div key={m.id}>
              {showDay && <p className="my-3 text-center text-xs text-stone-400">{d}</p>}
              <div className={`flex ${mine ? "justify-start" : "justify-end"}`}>
                <div
                  className={`max-w-[80%] whitespace-pre-line break-words rounded-2xl px-3 py-2 text-sm leading-7 ${
                    mine ? "rounded-br-sm bg-brand-600 text-white" : "rounded-bl-sm border border-stone-200 bg-white text-stone-800"
                  }`}
                >
                  {m.text}
                  <span className={`mt-0.5 block text-left text-[10px] ${mine ? "text-brand-100" : "text-stone-400"}`}>{clock(m.created)}</span>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      {/* نوشتن پیام */}
      {blocked ? (
        <p className="border-t border-stone-100 p-4 text-center text-sm text-stone-500">
          {blockedByMe ? "شما این گفتگو را مسدود کرده‌اید." : "این گفتگو مسدود شده است و پیام جدید فرستاده نمی‌شود."}
        </p>
      ) : isParty ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="border-t border-stone-100 p-3"
        >
          {error && <p className="mb-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
          <div className="flex items-end gap-2">
            <textarea
              value={text}
              rows={1}
              maxLength={MAX_LEN}
              placeholder="پیام خود را بنویسید…"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              className="max-h-32 min-h-11 flex-1 resize-y rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white hover:bg-brand-700 disabled:opacity-40"
            >
              {sending ? "…" : "ارسال"}
            </button>
          </div>
          {text.length > MAX_LEN - 100 && (
            <p className="mt-1 text-xs text-stone-400">{faDigits(text.length)} از {faDigits(MAX_LEN)} حرف</p>
          )}
        </form>
      ) : null}
    </div>
  );
}
