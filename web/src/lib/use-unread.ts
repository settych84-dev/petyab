"use client";

import { useEffect, useState } from "react";
import { browserPb } from "./pb-client";
import { useAuth } from "./use-auth";

/** تعداد گفتگوهایی که پیام خوانده‌نشده دارند (زنده به‌روز می‌شود) */
export function useUnread() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const pb = browserPb();
    let alive = true;
    const load = () =>
      pb
        .collection("conversations")
        .getList(1, 1, {
          filter: pb.filter("(owner = {:me} && owner_unread > 0) || (starter = {:me} && starter_unread > 0)", { me: user.id }),
          fields: "id",
          requestKey: null,
        })
        .then((r) => alive && setCount(r.totalItems))
        .catch(() => {});
    load();
    let unsub: (() => void) | undefined;
    pb.collection("conversations")
      .subscribe("*", load)
      .then((u) => {
        if (alive) unsub = u;
        else void u();
      })
      .catch(() => {});
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      alive = false;
      unsub?.();
      window.removeEventListener("focus", onFocus);
    };
  }, [user]);

  return user ? count : 0;
}
