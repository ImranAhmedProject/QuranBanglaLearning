"use client";
import Link from "next/link";
import { useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { matchSurahs } from "@/lib/quran/search";
import type { Surah } from "@/lib/types";
import styles from "./Quran.module.css";

export function SurahList({ surahs }: { surahs: Surah[] }) {
  const { t, lang, href, n } = useLocale();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"all" | Surah["type"]>("all");
  const list = (query ? matchSurahs(query, surahs) : surahs).filter((s) => type === "all" || s.type === type);

  return (
    <div className="stack">
      <div className={styles.filters}>
        <input className="input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("filterSurah")} aria-label={t("filterSurah")} />
        <div className="row">
          {(["all", "meccan", "medinan"] as const).map((value) => (
            <button key={value} className="chip" aria-pressed={type === value} onClick={() => setType(value)}>
              {t(value === "all" ? "allTypes" : value)}
            </button>
          ))}
        </div>
      </div>
      {list.length === 0 && <p className="notice">{t("noResults")}</p>}
      <ul className={`plain ${styles.surahGrid}`}>
        {list.map((s) => (
          <li key={s.n}>
            <Link href={href(`/surah/${s.slug}`)} className={styles.surahCard}>
              <span className={styles.star}>{n(s.n)}</span>
              <span className={styles.names}>
                <strong>{lang === "bn" ? s.bn : lang === "ar" ? s.ar : s.name}</strong>
                <small>{lang === "bn" ? s.meaningBn : s.meaningEn} · {n(s.count)} {t("ayahs")}</small>
              </span>
              <span className={`arabic ${styles.ar}`} lang="ar">{s.ar}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
