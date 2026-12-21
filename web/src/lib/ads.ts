import { serverPb } from "./pb";
import type { Ad } from "./types";

export interface AdFilters {
  kind?: string;
  species?: string;
  province?: string;
  city?: string;
  q?: string;
  page?: number;
}

// آگهی‌های تأییدشده‌ای که منقضی نشده‌اند، و آگهی‌های «پیدا شد»
const PUBLIC = "((status = 'approved' && expires_at > @now) || status = 'resolved')";

/** جستجوی آگهی‌ها با فیلتر؛ آگهی‌های ویژه اول و بعد جدیدترها */
export async function searchAds(f: AdFilters, perPage = 24) {
  const pb = serverPb();
  const parts = [PUBLIC];
  const params: Record<string, string> = {};
  if (f.kind) { parts.push("kind = {:kind}"); params.kind = f.kind; }
  if (f.species) { parts.push("species = {:species}"); params.species = f.species; }
  if (f.province) { parts.push("province = {:province}"); params.province = f.province; }
  if (f.city) { parts.push("city = {:city}"); params.city = f.city; }
  if (f.q) {
    parts.push("(title ~ {:q} || pet_name ~ {:q} || description ~ {:q} || breed ~ {:q} || city ~ {:q} || area ~ {:q})");
    params.q = f.q;
  }
  const res = await pb.collection("ads").getList<Ad>(f.page ?? 1, perPage, {
    filter: pb.filter(parts.join(" && "), params),
    sort: "-vip,-bumped_at,-created",
  });
  return res;
}

export async function getLatestAds(limit = 8) {
  const res = await searchAds({}, limit);
  return res.items;
}

export async function getAd(id: string) {
  const pb = serverPb();
  try {
    return await pb.collection("ads").getOne<Ad>(id);
  } catch {
    return null;
  }
}
