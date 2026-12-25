/** خواندن عکس؛ اول با createImageBitmap و اگر نشد با تگ img (برای مرورگرهای قدیمی‌تر و عکس‌های HEIC آیفون) */
async function loadImage(file: File): Promise<{ src: CanvasImageSource; width: number; height: number; done: () => void }> {
  try {
    const bitmap = await createImageBitmap(file);
    return { src: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("load failed"));
      img.src = url;
    });
    return { src: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
  }
}

/** کوچک کردن عکس در مرورگر قبل از آپلود (حداکثر ۱۲۸۰ پیکسل، JPEG) تا حجم کم شود */
export async function compressImage(file: File, maxSide = 1280, quality = 0.8): Promise<File> {
  const img = await loadImage(file);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(img.src, 0, 0, w, h);
  img.done();
  const blob: Blob = await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("compress failed"))), "image/jpeg", quality),
  );
  return new File([blob], (file.name || "photo").replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

/** شناسه‌ی ساده برای عکس‌ها (crypto.randomUUID فقط روی https کار می‌کند) */
export const tempId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
