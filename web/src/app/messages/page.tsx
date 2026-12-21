import Inbox from "./Inbox";

export const metadata = { title: "پیام‌های من" };

export default function MessagesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-black">💬 پیام‌های من</h1>
      <Inbox />
    </div>
  );
}
