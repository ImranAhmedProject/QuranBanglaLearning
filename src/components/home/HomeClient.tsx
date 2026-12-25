"use client";
import Link from "next/link";
import { Play } from "lucide-react";
import surahs from "@data/quran/surahs.json";
import { RECITERS, useAudio, type Track } from "@/components/audio/AudioProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { currentStreak, dateKey } from "@/lib/library/stats";
import { getLibrary, setPrefs, useLibrary } from "@/lib/library/store";
import { surahTracks } from "@/lib/quran/tracks";
import type { Surah } from "@/lib/types";
import styles from "./Home.module.css";

const all = surahs as Surah[];

export function PlayAyahButton({ track }: { track: Track }) {
  const { t } = useLocale();
  const { play } = useAudio();
  return <button className="btn" onClick={() => play([track])}><Play size={16} /> {t("play")}</button>;
}

export function ContinueReading() {
  const { t, lang, href, n } = useLocale();
  const last = useLibrary((l) => l.lastRead);
  const surah = last ? all[last.s - 1] : all[0];
  return (
    <section className="card stack">
      <h2>{t("continueReading")}</h2>
      {last ? (
        <p>{t("surah")} {lang === "bn" ? surah.bn : lang === "ar" ? surah.ar : surah.name} · {t("ayah")} {n(last.a)}</p>
      ) : (
        <p className="muted">{t("noLastRead")}</p>
      )}
      <Link className="btn" href={href(`/surah/${surah.slug}${last ? `#ayah-${last.a}` : ""}`)}>{t(last ? "continueReading" : "startReading")}</Link>
    </section>
  );
}

export function ProgressCard() {
  const { t, href, n } = useLocale();
  const activity = useLibrary((l) => l.activity);
  const read = useLibrary((l) => Object.keys(l.read).length);
  const goal = useLibrary((l) => l.prefs.dailyGoalMin);
  const minutes = Math.round((activity[dateKey()] ?? 0) / 60);
  return (
    <section className="card stack">
      <h2>{t("yourProgress")}</h2>
      <div className={styles.numbers}>
        <p><b>{n(currentStreak(activity))}</b>{t("streak")}</p>
        <p><b>{n(minutes)}/{n(goal)}</b>{t("minutes")}</p>
        <p><b>{n(read)}</b>{t("ayahsRead")}</p>
      </div>
      <div className="meter" role="progressbar" aria-label={t("dailyGoal")} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(minutes, goal)}>
        <i style={{ width: `${Math.min(100, (minutes / goal) * 100)}%` }} />
      </div>
      <Link className="btn ghost" href={href("/statistics")}>{t("statistics")}</Link>
    </section>
  );
}

export function AudioShowcase() {
  const { t, lang, href, n } = useLocale();
  const { play } = useAudio();
  const reciter = useLibrary((l) => l.prefs.reciter);
  return (
    <div className="stack">
      <div className="row">
        <select className="select" value={reciter} aria-label={t("reciter")} onChange={(e) => setPrefs({ reciter: e.target.value })}>
          {RECITERS.map((r) => <option key={r.id} value={r.id}>{lang === "bn" ? r.bn : r.name}</option>)}
        </select>
        <Link className={styles.more} href={href("/listen")}>{t("viewAll")}</Link>
      </div>
      <div className={styles.tracks}>
        {[1, 36, 55, 56, 67, 112].map((id) => {
          const s = all[id - 1];
          return (
            <button key={id} onClick={() => play(surahTracks(s, all, RECITERS.find((r) => r.id === getLibrary().prefs.reciter)?.audioType === "surah"))}>
              <Play size={16} aria-hidden />
              <span>{lang === "bn" ? s.bn : lang === "ar" ? s.ar : s.name}<small>{n(s.count)} {t("ayahs")}</small></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
