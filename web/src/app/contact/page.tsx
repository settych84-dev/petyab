import { Suspense } from "react";
import Prose from "@/components/Prose";
import { CONTACT } from "@/lib/constants";
import { faDigits } from "@/lib/format";
import ContactForm from "./ContactForm";

export const metadata = { title: "تماس با ما" };

export default function ContactPage() {
  return (
    <Prose title="تماس با ما">
      <p>سؤال، پیشنهاد یا گزارش آگهی مشکوک دارید؟ از فرم زیر برای ما بنویسید. معمولاً تا یک روز کاری پاسخ می‌دهیم.</p>
      <ul>
        {CONTACT.email && <li>ایمیل: <a href={`mailto:${CONTACT.email}`} dir="ltr">{CONTACT.email}</a></li>}
        {CONTACT.phone && <li>تلفن: <span dir="ltr">{faDigits(CONTACT.phone)}</span></li>}
        {CONTACT.telegram && <li>تلگرام: <a href={`https://t.me/${CONTACT.telegram}`} dir="ltr">@{CONTACT.telegram}</a></li>}
      </ul>
      <Suspense fallback={<div className="mt-6 h-80 animate-pulse rounded-2xl bg-stone-100" />}>
        <ContactForm />
      </Suspense>
    </Prose>
  );
}
