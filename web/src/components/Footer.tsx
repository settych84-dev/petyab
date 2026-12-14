import Link from "next/link";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

const LINKS = [
  ["/about", "درباره ما"],
  ["/contact", "تماس با ما"],
  ["/rules", "قوانین و مقررات"],
  ["/privacy", "حریم خصوصی"],
];

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-stone-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 text-sm text-stone-500 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-bold text-stone-700">🐾 {SITE_NAME}</p>
          <p className="mt-1">{SITE_TAGLINE}</p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="hover:text-brand-700 hover:underline">{label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
