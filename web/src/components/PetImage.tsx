import { SPECIES_BG, SPECIES_IMAGE, SPECIES_LABELS } from "@/lib/constants";
import type { Species } from "@/lib/types";

/** کادر تصویر حیوان، برای آگهی‌هایی که عکس ندارند */
export default function PetImage({ species, className = "" }: { species: Species; className?: string }) {
  return (
    <div className={`flex items-center justify-center ${className}`} style={{ background: SPECIES_BG[species] }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={SPECIES_IMAGE[species]} alt={SPECIES_LABELS[species]} className="h-full w-auto max-w-full object-contain" />
    </div>
  );
}
