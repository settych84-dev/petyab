import PocketBase from "pocketbase";

// آدرس سرور PocketBase (دیتابیس). در حالت توسعه روی کامپیوتر خودمان اجرا می‌شود.
export const PB_URL = process.env.NEXT_PUBLIC_PB_URL ?? "http://127.0.0.1:8090";

/** یک اتصال تازه به PocketBase برای استفاده در سمت سرور */
export function serverPb() {
  const pb = new PocketBase(PB_URL);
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
