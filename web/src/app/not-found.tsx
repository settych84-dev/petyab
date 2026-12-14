import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <div className="text-6xl">🐾</div>
      <h1 className="mt-4 text-2xl font-black">صفحه پیدا نشد</h1>
      <Link href="/" className="mt-4 inline-block text-brand-600 hover:underline">برگشت به صفحه اصلی</Link>
    </div>
  );
}
