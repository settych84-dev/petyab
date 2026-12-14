import { Suspense } from "react";
import EditAd from "./EditAd";

export const metadata = { title: "ویرایش آگهی" };

export default function EditPage({ params }: PageProps<"/my/edit/[id]">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-black">ویرایش آگهی</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-100" />}>
        <EditAd params={params} />
      </Suspense>
    </div>
  );
}
