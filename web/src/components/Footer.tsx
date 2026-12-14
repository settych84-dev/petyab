import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-stone-50">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-stone-500">
        <p className="font-bold text-stone-700">🐾 {SITE_NAME}</p>
        <p className="mt-1">{SITE_TAGLINE}</p>
      </div>
    </footer>
  );
}
