"use client";
import Link from "next/link";
import { Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { useEffect, useState } from "react";
import surahs from "@data/quran/surahs.json";
import { useLocale } from "@/components/providers/LocaleProvider";
import { setPrefs, useLibrary } from "@/lib/library/store";
import { RECITERS, useAudio } from "./AudioProvider";
import styles from "./PlayerBar.module.css";

export function PlayerBar() {
  const { current, playing, failed, fullSurah, element, toggle, stop, step, seek } = useAudio();
  const { t, href, n, lang } = useLocale();
  const reciter = useLibrary((l) => l.prefs.reciter);
  const rate = useLibrary((l) => l.prefs.rate);
  const [time, setTime] = useState({ at: 0, of: 0 });

  useEffect(() => {
    const audio = element.current;
    if (!audio) return;
    const onTime = () => setTime({ at: audio.currentTime, of: audio.duration || 0 });
    audio.addEventListener("timeupdate", onTime);
    return () => audio.removeEventListener("timeupdate", onTime);
  }, [element]);

  if (!current) return null;
  const surah = surahs[current.s - 1];
  const where = `${lang === "bn" ? surah.bn : lang === "ar" ? surah.ar : surah.name} · ${fullSurah ? t("wholeSurah") : `${t("ayah")} ${n(current.a)}`}`;

  return (
    <aside className={styles.bar} aria-label={t("listen")}>
      <input className={styles.seek} type="range" min={0} max={time.of || 0} step="any" value={Math.min(time.at, time.of || 0)}
        aria-label={t("listen")} onChange={(e) => seek(Number(e.target.value))} />
      <div className={styles.row}>
        <Link href={href(`/surah/${surah.slug}#ayah-${current.a}`)} className={styles.title}>{where}</Link>
        <div className={styles.controls}>
          <button className="icon-btn" onClick={() => step(-1)} aria-label={t("previous")}><SkipBack size={18} /></button>
          <button className={styles.main} onClick={toggle} aria-label={playing ? t("pause") : t("play")}>
            {playing ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <button className="icon-btn" onClick={() => step(1)} aria-label={t("next")}><SkipForward size={18} /></button>
        </div>
        <div className={styles.extra}>
          <select className="select" value={reciter} aria-label={t("reciter")} onChange={(e) => setPrefs({ reciter: e.target.value })}>
            {RECITERS.map((r) => <option key={r.id} value={r.id}>{lang === "bn" ? r.bn : r.name}</option>)}
          </select>
          <select className="select" value={rate} aria-label={t("speed")} onChange={(e) => setPrefs({ rate: Number(e.target.value) })}>
            {[0.75, 1, 1.25, 1.5, 2].map((v) => <option key={v} value={v}>{v}×</option>)}
          </select>
          <button className="icon-btn" onClick={stop} aria-label={t("close")}><X size={18} /></button>
        </div>
      </div>
      {failed && <p className={styles.error} role="alert">{t("audioError")}</p>}
    </aside>
  );
}
