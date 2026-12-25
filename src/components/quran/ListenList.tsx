"use client";
import { Play } from "lucide-react";
import { RECITERS, useAudio } from "@/components/audio/AudioProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { getLibrary, setPrefs, useLibrary } from "@/lib/library/store";
import { surahTracks } from "@/lib/quran/tracks";
import type { Surah } from "@/lib/types";
import styles from "./Quran.module.css";

export function ListenList({ surahs }: { surahs: Surah[] }) {
  const { t, lang, n } = useLocale();
  const reciter = useLibrary((l) => l.prefs.reciter);
  const { play, current } = useAudio();
  const start = (surah: Surah) => {
    const full = RECITERS.find((r) => r.id === getLibrary().prefs.reciter)?.audioType === "surah";
    play(surahTracks(surah, surahs, full));
  };
  return (
    <div className="stack">
      <h2>{t("reciter")}</h2>
      <div className="row">
        {RECITERS.map((r) => (
          <button key={r.id} className="chip" aria-pressed={r.id === reciter} onClick={() => setPrefs({ reciter: r.id })}>{lang === "bn" ? r.bn : r.name}</button>
        ))}
      </div>
      <ul className={`plain ${styles.surahGrid}`}>
        {surahs.map((s) => (
          <li key={s.n}>
            <button className={styles.surahCard} style={{ width: "100%", cursor: "pointer", textAlign: "start" }} onClick={() => start(s)}
              aria-current={current?.s === s.n ? "true" : undefined}>
              <span className={styles.star}>{n(s.n)}</span>
              <span className={styles.names}><strong>{lang === "bn" ? s.bn : lang === "ar" ? s.ar : s.name}</strong><small>{n(s.count)} {t("ayahs")}</small></span>
              <Play size={18} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
