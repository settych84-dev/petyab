import Wizard from "@/components/new-ad/Wizard";

export const metadata = { title: "ثبت آگهی" };

export default function NewAdPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-black">ثبت آگهی رایگان</h1>
      <Wizard />
    </div>
  );
}
