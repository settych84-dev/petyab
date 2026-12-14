import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import "./globals.css";

// فونت فارسی وزیرمتن؛ موقع ساخت سایت دانلود و روی سرور خودمان نگه داشته می‌شود
const vazir = Vazirmatn({ subsets: ["arabic", "latin"], variable: "--font-vazir" });

export const metadata: Metadata = {
  // آدرس اصلی سایت (برای پیش‌نمایش لینک‌ها در تلگرام و واتس‌اپ)
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${SITE_NAME} | ${SITE_TAGLINE}`, template: `%s | ${SITE_NAME}` },
  description: "ثبت رایگان آگهی حیوان گمشده و پیداشده. سگ، گربه، پرنده و حیوانات دیگر را در شهر خودتان پیدا کنید.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={`${vazir.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-stone-50/50 font-sans text-stone-800">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
