export type AdKind = "lost" | "found";
export type Species = "dog" | "cat" | "bird" | "other";
export type AdStatus = "pending" | "approved" | "rejected" | "resolved";

export interface Ad {
  id: string;
  collectionId: string;
  kind: AdKind;
  species: Species;
  title: string;
  description: string;
  breed: string;
  color: string;
  gender: "male" | "female" | "unknown" | "";
  age: string;
  province: string;
  city: string;
  area: string;
  location: { lat: number; lon: number };
  event_date: string;
  photos: string[];
  contact_phone: string;
  reward: number;
  status: AdStatus;
  vip: boolean;
  views: number;
  expires_at: string;
  bumped_at: string;
  reject_reason: string;
  owner: string;
  created: string;
  updated: string;
}
