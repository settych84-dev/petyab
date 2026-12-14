import MyAds from "./MyAds";

export const metadata = { title: "آگهی‌های من" };

export default function MyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <MyAds />
    </div>
  );
}
