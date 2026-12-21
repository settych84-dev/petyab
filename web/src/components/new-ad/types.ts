import type { AdKind, Species } from "@/lib/types";

export interface Draft {
  kind: AdKind | "";
  species: Species | "";
  title: string;
  pet_name: string;
  breed: string;
  color: string;
  gender: "" | "male" | "female" | "unknown";
  age: string;
  province: string;
  city: string;
  area: string;
  lat: number | null;
  lon: number | null;
  event_date: string; // yyyy-mm-dd
  reward: string;
  description: string;
  contact_method: "both" | "chat" | "phone";
}

export interface Photo {
  id: string;
  /** عکس تازه که هنوز آپلود نشده */
  file?: File;
  /** اسم عکسی که قبلاً روی سرور ذخیره شده (در حالت ویرایش) */
  existing?: string;
  preview: string;
}

export const emptyDraft: Draft = {
  kind: "", species: "", title: "", pet_name: "", breed: "", color: "", gender: "", age: "",
  province: "", city: "", area: "", lat: null, lon: null, event_date: "", reward: "", description: "", contact_method: "both",
};

export const MAX_PHOTOS = 3;
