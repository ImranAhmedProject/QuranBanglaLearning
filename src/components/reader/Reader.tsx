"use client";
import Link from "next/link";
import { Play, Settings2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, type CSSProperties } from "react";
import { useAudio, type Track } from "@/components/audio/AudioProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { setPrefs, useLibrary } from "@/lib/library/store";
import type { Verse, VerseGroup } from "@/lib/types";
import { ReadingSettings } from "./ReadingSettings";
import { useJson } from "./useJson";
import { useReadingTracker } from "./useReadingTracker";
import { VerseCard, type Word } from "./VerseCard";
import styles from "./Reader.module.css";

interface Props { groups: VerseGroup[]; bismillah: string; captions?: Record<string, string> }

export function Reader({ groups, bismillah, captions }: Props) {
  const { t, lang, href, n } = useLocale();
  const prefs = useLibrary((l) => l.prefs);
  const { current, playing, fullSurah, play, toggle } = useAudio();
  const container = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const single = groups.length === 1;
  const count = groups.reduce((sum, g) => sum + g.verses.length, 0);
  useReadingTracker(container, count);

  const surahIds = groups.map((g) => g.surah.n);
  // The word file also carries the Bengali pronunciation.
  const words = useJson<{ a: Word[][] }>(prefs.wbw || (prefs.tr && lang === "bn") ? surahIds.map((s) => `/data/wbw/${s}.json`) : []);
  const extras = useJson<string[]>(prefs.extraLang ? surahIds.map((s) => `/data/translations/${prefs.extraLang}/${s}.json`) : []);

  const tracks = useMemo<Track[]>(
    () => groups.flatMap(({ surah, verses }) => verses.map((v) => ({ s: v.s, a: v.a, g: v.g, title: `${surah.name} ${v.s}:${v.a}` }))),
    [groups],
  );
  const queue = useCallback(
    () => (fullSurah ? tracks.filter((track, i) => tracks.findIndex((x) => x.s === track.s) === i) : tracks),
    [fullSurah, tracks],
  );

  // Keep one stable callback so hundreds of memoised verse cards don't re-render.
  const handler = useRef<(verse: Verse) => void>(() => {});
  useEffect(() => {
    handler.current = (verse) => {
      if (current?.g === verse.g) return toggle();
      const list = queue();
      play(list, Math.max(0, list.findIndex((x) => (fullSurah ? x.s === verse.s : x.g === verse.g))));
    };
  });
  const onPlay = useCallback((verse: Verse) => handler.current(verse), []);

  useEffect(() => {
    if (!current || fullSurah) return;
    const node = container.current?.querySelector(`[data-g="${current.g}"]`);
    if (!node) return;
    const box = node.getBoundingClientRect();
    if (box.top < 80 || box.bottom > window.innerHeight - 140) node.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [current, fullSurah]);

  const style = {
    "--arabic-size": `${prefs.arabicSize}px`,
    "--text-size": `${prefs.textSize}px`,
    ...(prefs.arabicFont === "system" ? { "--arabic": '"Traditional Arabic", "Noto Naskh Arabic", serif' } : {}),
  } as CSSProperties;

  return (
    <div ref={container} className={styles.reader} style={style}>
      <div className={styles.toolbar}>
        <button className="btn" onClick={() => play(queue())}><Play size={16} /> {t("playAll")}</button>
        {(["bn", "en", "tr", "wbw", "tajweed"] as const).map((key) => (
          <button key={key} className="chip" aria-pressed={prefs[key]} onClick={() => setPrefs({ [key]: !prefs[key] })}>
            {t(key === "bn" ? "searchBengali" : key === "en" ? "searchEnglish" : key === "tr" ? "pronunciation" : key === "wbw" ? "showWbw" : "tajweed")}
          </button>
        ))}
        <button className="chip" onClick={() => dialog.current?.showModal()}><Settings2 size={16} />&nbsp;{t("settings")}</button>
      </div>

      <dialog ref={dialog} className={styles.dialog} aria-label={t("readerSettings")}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className={styles.dialogBody}>
          <div className="row between">
            <h2>{t("readerSettings")}</h2>
            <button className="icon-btn" onClick={() => dialog.current?.close()} aria-label={t("close")}><X /></button>
          </div>
          <ReadingSettings />
        </div>
      </dialog>

      {groups.map(({ surah, verses }) => (
        <section key={`${surah.n}-${verses[0].a}`} aria-label={surah.name} className={styles.group}>
          {!single && (
            <h2 className={styles.groupTitle}>
              <Link href={href(`/surah/${surah.slug}`)}>{t("surah")} {lang === "bn" ? surah.bn : lang === "ar" ? surah.ar : surah.name}</Link>
              <small>{n(surah.n)}</small>
            </h2>
          )}
          {verses[0].a === 1 && surah.n !== 1 && surah.n !== 9 && <p className={`arabic ${styles.bismillah}`} lang="ar">{bismillah}</p>}
          {verses.map((verse) => (
            <VerseCard
              key={verse.g}
              verse={verse}
              surah={surah}
              prefs={prefs}
              anchor={single ? `ayah-${verse.a}` : `v-${verse.s}-${verse.a}`}
              active={!fullSurah && current?.g === verse.g}
              playing={!fullSurah && playing && current?.g === verse.g}
              words={words[`/data/wbw/${verse.s}.json`]?.a[verse.a - 1]}
              extra={extras[`/data/translations/${prefs.extraLang}/${verse.s}.json`]?.[verse.a - 1]}
              caption={captions?.[`${verse.s}:${verse.a}`]}
              onPlay={onPlay}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
