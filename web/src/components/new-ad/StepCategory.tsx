import { SPECIES_EMOJI, SPECIES_LABELS } from "@/lib/constants";
import type { AdKind, Species } from "@/lib/types";
import type { Draft } from "./types";

const KINDS: { value: AdKind; icon: string; title: string; text: string }[] = [
  { value: "lost", icon: "😿", title: "حیوانم گم شده", text: "دنبال حیوان خانگی خودم می‌گردم" },
  { value: "found", icon: "🤲", title: "حیوانی پیدا کردم", text: "دنبال صاحب حیوانی هستم که پیدا کرده‌ام" },
];

export default function StepCategory({
  draft,
  update,
}: {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
}) {
  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 font-bold">نوع آگهی</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {KINDS.map((k) => (
            <button
              key={k.value}
              type="button"
              onClick={() => update({ kind: k.value })}
              className={`rounded-2xl border-2 p-5 text-right transition ${
                draft.kind === k.value ? "border-brand-600 bg-brand-50" : "border-stone-200 bg-white hover:border-brand-400"
              }`}
            >
              <div className="text-4xl">{k.icon}</div>
              <div className="mt-2 text-lg font-black">{k.title}</div>
              <div className="text-sm text-stone-500">{k.text}</div>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-bold">چه حیوانی؟</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(Object.keys(SPECIES_LABELS) as Species[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => update({ species: s })}
              className={`rounded-2xl border-2 p-4 transition ${
                draft.species === s ? "border-brand-600 bg-brand-50" : "border-stone-200 bg-white hover:border-brand-400"
              }`}
            >
              <div className="text-5xl">{SPECIES_EMOJI[s]}</div>
              <div className="mt-2 font-bold">{SPECIES_LABELS[s]}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
