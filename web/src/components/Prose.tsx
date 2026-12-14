/** قالب ساده برای صفحه‌های متنی (قوانین، درباره ما و …) */
export default function Prose({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-black">{title}</h1>
      {updated && <p className="mt-2 text-sm text-stone-400">آخرین به‌روزرسانی: {updated}</p>}
      <div className="mt-8 space-y-4 leading-8 text-stone-700 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-black [&_h2]:text-stone-900 [&_li]:mr-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ul]:list-disc [&_ul]:space-y-2 [&_a]:text-brand-700 [&_a]:underline">
        {children}
      </div>
    </div>
  );
}
