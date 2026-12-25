"use client";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/providers/LocaleProvider";

export function TafsirPicker({ surahs, sources, surah, ayah, source }: {
  surahs: { n: number; name: string; bn: string; count: number }[]; sources: readonly { id: string; name: string }[];
  surah: number; ayah: number; source: string;
}) {
  const { t, href, lang, n } = useLocale();
  const router = useRouter();
  const go = (s: number, a: number, src = source) => router.push(href(`/tafsir/${s}/${a}?source=${src}`));
  return (
    <div className="row">
      <select className="select" aria-label={t("surah")} value={surah} onChange={(e) => go(Number(e.target.value), 1)}>
        {surahs.map((s) => <option key={s.n} value={s.n}>{n(s.n)}. {lang === "bn" ? s.bn : s.name}</option>)}
      </select>
      <select className="select" aria-label={t("ayah")} value={ayah} onChange={(e) => go(surah, Number(e.target.value))}>
        {Array.from({ length: surahs[surah - 1].count }, (_, i) => <option key={i} value={i + 1}>{t("ayah")} {n(i + 1)}</option>)}
      </select>
      <select className="select" aria-label={t("tafsirSource")} value={source} onChange={(e) => go(surah, ayah, e.target.value)}>
        {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </div>
  );
}
