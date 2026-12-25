import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/pets/lost.webp" alt="" className="mx-auto h-36 w-36 rounded-3xl object-cover" />
      <h1 className="mt-4 text-2xl font-black">صفحه پیدا نشد</h1>
      <Link href="/" className="mt-4 inline-block text-brand-600 hover:underline">برگشت به صفحه اصلی</Link>
    </div>
  );
}
