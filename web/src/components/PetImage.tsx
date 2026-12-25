import { SPECIES_BG, SPECIES_IMAGE, SPECIES_LABELS } from "@/lib/constants";
import type { Species } from "@/lib/types";

/** کادر تصویر حیوان، برای آگهی‌هایی که عکس ندارند (با برچسب «عکس نمونه») */
export default function PetImage({ species, className = "" }: { species: Species; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: SPECIES_BG[species] }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={SPECIES_IMAGE[species]} alt={SPECIES_LABELS[species]} className="absolute inset-0 h-full w-full object-cover" />
      <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-bold text-white">عکس نمونه</span>
    </div>
  );
}
