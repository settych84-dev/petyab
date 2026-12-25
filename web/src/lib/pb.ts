import PocketBase from "pocketbase";

// آدرس سرور PocketBase (دیتابیس). در حالت توسعه روی کامپیوتر خودمان اجرا می‌شود.
export const PB_URL = process.env.NEXT_PUBLIC_PB_URL ?? "http://127.0.0.1:8090";

// روی سرور اصلی، صفحه‌ها مستقیم (بدون رفتن به اینترنت) به دیتابیس وصل می‌شوند
const SERVER_PB_URL = process.env.PB_INTERNAL_URL ?? PB_URL;

/** یک اتصال تازه به PocketBase برای استفاده در سمت سرور */
export function serverPb() {
  const pb = new PocketBase(SERVER_PB_URL);
  pb.autoCancellation(false);
  return pb;
}

/** آدرس عکس یک رکورد؛ thumb مثل "400x300" نسخه کوچک‌شده را می‌دهد */
export function fileUrl(
  record: { id: string; collectionId: string },
  filename: string,
  thumb?: string,
) {
  const base = `${PB_URL}/api/files/${record.collectionId}/${record.id}/${filename}`;
  return thumb ? `${base}?thumb=${thumb}` : base;
}
