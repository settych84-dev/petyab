import { KIND_LABELS, KIND_STYLES } from "@/lib/constants";
import type { AdKind } from "@/lib/types";

export default function KindBadge({ kind, resolved }: { kind: AdKind; resolved?: boolean }) {
  if (resolved) {
    return <span className="rounded-full bg-stone-800 px-2.5 py-0.5 text-xs font-bold text-white">به خانه برگشت 🏠</span>;
  }
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${KIND_STYLES[kind]}`}>
      {KIND_LABELS[kind]}
    </span>
  );
}
