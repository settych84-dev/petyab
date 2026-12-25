"use client";

import { useState } from "react";
import { PROVINCES } from "@/lib/constants";
import SearchSelect from "./SearchSelect";

/** انتخاب استان با جستجو، برای فرم‌های ساده (مقدار با اسم `name` فرستاده می‌شود) */
export default function ProvinceSelect({ name, defaultValue = "", className }: { name: string; defaultValue?: string; className: string }) {
  const [v, setV] = useState(defaultValue);
  return <SearchSelect name={name} options={PROVINCES} value={v} onChange={setV} allLabel="همه‌ی استان‌ها" className={className} emptyText="استانی با این اسم پیدا نشد." />;
}
