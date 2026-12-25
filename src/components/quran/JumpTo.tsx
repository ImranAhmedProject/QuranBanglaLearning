"use client";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/providers/LocaleProvider";

export function JumpTo({ base, total, value, label }: { base: string; total: number; value: number; label: string }) {
  const { href, n, t } = useLocale();
  const router = useRouter();
  return (
    <label className="row">
      <span>{t("jumpTo")}</span>
      <select className="select" value={value} onChange={(e) => router.push(href(`${base}/${e.target.value}`))}>
        {Array.from({ length: total }, (_, i) => <option key={i} value={i + 1}>{label} {n(i + 1)}</option>)}
      </select>
    </label>
  );
}
