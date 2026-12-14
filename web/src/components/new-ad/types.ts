import type { AdKind, Species } from "@/lib/types";

export interface Draft {
  kind: AdKind | "";
  species: Species | "";
  title: string;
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
}

export interface Photo {
  id: string;
  file: File;
  preview: string;
}

export const emptyDraft: Draft = {
  kind: "", species: "", title: "", breed: "", color: "", gender: "", age: "",
  province: "", city: "", area: "", lat: null, lon: null, event_date: "", reward: "", description: "",
};

export const MAX_PHOTOS = 3;
