import { Suspense } from "react";
import Poster from "./Poster";

export const metadata = { title: "پوستر چاپی آگهی", robots: { index: false } };

export default function PosterPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto my-8 h-[80vh] max-w-3xl animate-pulse rounded-2xl bg-stone-100" />}>
      <Poster params={params} />
    </Suspense>
  );
}
