"use client";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useLibrary } from "@/lib/library/store";

export function SurahProgress({ surah, count }: { surah: number; count: number }) {
  const { t, n } = useLocale();
  const read = useLibrary((l) => {
    let total = 0;
    for (let a = 1; a <= count; a++) if (l.read[`${surah}:${a}`]) total++;
    return total;
  });
  return (
    <div style={{ width: "min(100%, 18rem)" }}>
      <div className="meter" role="progressbar" aria-label={t("progressSurah")} aria-valuemin={0} aria-valuemax={count} aria-valuenow={read}>
        <i style={{ width: `${(read / count) * 100}%`, background: "var(--gold)" }} />
      </div>
      <p className="small">{t("progressSurah")}: {n(read)}/{n(count)}</p>
    </div>
  );
}
