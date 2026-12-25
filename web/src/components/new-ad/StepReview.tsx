import KindBadge from "@/components/KindBadge";
import PetImage from "@/components/PetImage";
import { CONTACT_METHODS, GENDER_LABELS, SPECIES_LABELS } from "@/lib/constants";
import { toman } from "@/lib/format";
import type { AdKind, Species } from "@/lib/types";
import { finalTitle, type Draft, type Photo } from "./types";

export function rewardNumber(s: string) {
  return Number(s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))) || 0;
}

/** پیش‌نمایش آگهی همان‌طور که دیگران می‌بینند */
export default function StepReview({ draft, photos }: { draft: Draft; photos: Photo[] }) {
  const rows: [string, string][] = [
    ["اسم", draft.kind === "lost" ? draft.pet_name : ""],
    ["حیوان", SPECIES_LABELS[draft.species as Species]],
    ["نژاد", draft.breed],
    ["رنگ", draft.color],
    ["جنسیت", draft.gender ? GENDER_LABELS[draft.gender] : ""],
    ["سن", draft.age],
    ["محل", [draft.province, draft.city, draft.area].filter(Boolean).join("، ")],
    ["روی نقشه", draft.lat !== null ? "مشخص شده ✓" : ""],
    [draft.kind === "lost" ? "تاریخ گم شدن" : "تاریخ پیدا شدن",
      draft.event_date ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "long" }).format(new Date(draft.event_date)) : ""],
    ["راه تماس", CONTACT_METHODS.find((m) => m.value === (draft.contact_method || "both"))?.label ?? ""],
  ];
  const reward = rewardNumber(draft.reward);

  return (
    <div>
      <p className="mb-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-700">
        آگهی شما این شکلی نمایش داده می‌شود. اگر چیزی را باید درست کنید، «قبلی» را بزنید.
      </p>
      <div className="grid gap-5 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-2">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-1">
          {photos.length ? (
            photos.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.id} src={p.preview} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
            ))
          ) : (
            <PetImage species={draft.species as Species} className="col-span-3 aspect-[4/3] overflow-hidden rounded-xl sm:col-span-1" />
          )}
        </div>
        <div>
          <KindBadge kind={draft.kind as AdKind} />
          <h2 className="mt-2 text-xl font-black">{finalTitle(draft)}</h2>
          {reward > 0 && <p className="mt-2 rounded-xl bg-amber-50 p-2 text-sm font-bold text-amber-800">مژدگانی: {toman(reward)}</p>}
          <dl className="mt-3 divide-y divide-stone-100 text-sm">
            {rows.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2">
                <dt className="text-stone-500">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          {draft.description && <p className="mt-3 whitespace-pre-line text-sm leading-7 text-stone-700">{draft.description}</p>}
        </div>
      </div>
    </div>
  );
}
