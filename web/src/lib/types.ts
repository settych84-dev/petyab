export type AdKind = "lost" | "found";
export type Species = "dog" | "cat" | "bird" | "other";
export type ContactMethod = "both" | "chat" | "phone";
export type AdStatus = "pending" | "approved" | "rejected" | "resolved";

export interface Ad {
  id: string;
  collectionId: string;
  kind: AdKind;
  species: Species;
  title: string;
  pet_name: string;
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
  /** فقط برای صاحب آگهی و مدیر برگردانده می‌شود؛ بقیه با دکمه‌ی «نمایش شماره» */
  contact_phone?: string;
  reward: number;
  /** both یا خالی = تلفن و چت، chat = فقط چت، phone = فقط تلفن */
  contact_method: ContactMethod | "";
  status: AdStatus;
  vip: boolean;
  views: number;
  expires_at: string;
  bumped_at: string;
  reject_reason: string;
  owner: string;
  created: string;
  updated: string;
  /** فقط برای مدیر: تعداد آگهی‌های فعال مشابه همین کاربر */
  similar_count?: number;
  expand?: { owner?: { id: string; phone: string; is_banned?: boolean } };
}

export interface Conversation {
  id: string;
  ad: string;
  ad_title: string;
  ad_kind: AdKind | "";
  owner: string;
  starter: string;
  last_message: string;
  last_message_at: string;
  owner_unread: number;
  starter_unread: number;
  blocked_by: string;
  reported: boolean;
  created: string;
  expand?: { owner?: { id: string; phone: string }; starter?: { id: string; phone: string } };
}

export interface ChatMessage {
  id: string;
  conversation: string;
  sender: string;
  text: string;
  created: string;
}
