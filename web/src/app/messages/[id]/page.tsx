import { Suspense } from "react";
import ChatRoom from "./ChatRoom";

export const metadata = { title: "گفتگو" };

export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-100" />}>
        <ChatRoom params={params} />
      </Suspense>
    </div>
  );
}
