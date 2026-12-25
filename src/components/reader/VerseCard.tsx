"use client";
import Link from "next/link";
import { Bookmark, BookmarkCheck, BookOpenText, Copy, NotebookPen, Pause, Play, Share2 } from "lucide-react";
import { memo, useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { saveNote, toggleBookmark } from "@/lib/library/actions";
import type { Prefs } from "@/lib/library/model";
import { useLibrary } from "@/lib/library/store";
import { tajweedSegments } from "@/lib/quran/tajweed";
import type { Surah, Verse } from "@/lib/types";
import styles from "./Reader.module.css";

/** [arabic, bengali, english, transliteration, bengali transliteration, morphology] */
export type Word = [string, string, string, string, string, unknown?];

interface Props {
  verse: Verse; surah: Surah; prefs: Prefs; anchor: string;
  playing: boolean; active: boolean; words?: Word[]; extra?: string; caption?: string;
  onPlay: (verse: Verse) => void;
}

export function ArabicText({ text, tajweed }: { text: string; tajweed: boolean }) {
  if (!tajweed) return <>{text}</>;
  return <>{tajweedSegments(text).map((s, i) => (s.rule ? <span key={i} className={`tj-${s.rule}`}>{s.text}</span> : s.text))}</>;
}

export const VerseCard = memo(function VerseCard({ verse, surah, prefs, anchor, playing, active, words, extra, caption, onPlay }: Props) {
  const { t, lang, href, n } = useLocale();
  const key = `${verse.s}:${verse.a}`;
  const bookmark = useLibrary((l) => l.bookmarks[key]);
  const note = useLibrary((l) => l.notes[key]);
  const bookmarked = Boolean(bookmark && !bookmark.d);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const hidden = prefs.hifz && !revealed;

  const name = lang === "bn" ? surah.bn : lang === "ar" ? surah.ar : surah.name;
  const reference = `${t("surah")} ${name} ${n(verse.s)}:${n(verse.a)}`;
  const url = () => `${location.origin}${href(`/surah/${surah.slug}`)}#ayah-${verse.a}`;

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked by the browser; nothing to recover.
    }
  };
  const share = async () => {
    const data = { title: reference, text: `${verse.ar}\n${lang === "en" ? verse.en : verse.bn}`, url: url() };
    if (navigator.share) await navigator.share(data).catch(() => {});
    else await copy(data.url);
  };

  return (
    <article id={anchor} data-verse={key} data-g={verse.g} className={`${styles.verse} ${active ? styles.active : ""}`}>
      {caption && <p className={styles.caption}>{caption}</p>}
      <div className={styles.meta}>
        <span className={styles.number}>{n(verse.a)}</span>
        <Link href={href(`/juz/${verse.j}`)}>{t("juz")} {n(verse.j)}</Link>
        <Link href={href(`/page/${verse.p}`)}>{t("page")} {n(verse.p)}</Link>
        {verse.sj && <span className={styles.sajdah}>۩ {t("sajdah")}</span>}
      </div>

      <div className={styles.arabicWrap}>
        {prefs.wbw && words ? (
          <ol className={`${styles.words} ${hidden ? styles.blur : ""}`} lang="ar">
            {words.map((w, i) => (
              <li key={i}>
                <span className="arabic"><ArabicText text={w[0]} tajweed={prefs.tajweed} /></span>
                <span lang={lang === "bn" ? "bn" : "en"} dir="ltr">{lang === "bn" ? w[1] : w[2]}</span>
                {prefs.tr && <small dir="ltr">{lang === "bn" ? w[4] : w[3]}</small>}
              </li>
            ))}
          </ol>
        ) : (
          <p className={`arabic ${styles.ayah} ${hidden ? styles.blur : ""}`} lang="ar" aria-hidden={hidden}>
            <ArabicText text={verse.ar} tajweed={prefs.tajweed} />
          </p>
        )}
        {hidden && <button className={`chip ${styles.reveal}`} onClick={() => setRevealed(true)}>{t("tapReveal")}</button>}
      </div>

      {prefs.tr && !prefs.wbw && (lang === "bn"
        ? words && <p className={styles.tr} lang="bn" dir="ltr">{words.map((w) => w[4]).join(" ")}</p>
        : <p className={styles.tr} lang="en" dir="ltr">{verse.tr}</p>)}
      {prefs.bn && <p className={styles.translation} lang="bn" dir="ltr">{verse.bn}</p>}
      {prefs.en && <p className={styles.translation} lang="en" dir="ltr">{verse.en}</p>}
      {extra && <p className={styles.translation} lang={prefs.extraLang} dir="auto">{extra}</p>}

      <div className={styles.actions}>
        <button className="icon-btn" onClick={() => onPlay(verse)} aria-label={`${playing ? t("pause") : t("play")} ${key}`}>
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </button>
        <button className="icon-btn" onClick={() => toggleBookmark(key)} aria-pressed={bookmarked} aria-label={bookmarked ? t("bookmarked") : t("bookmark")}>
          {bookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
        </button>
        <button className="icon-btn" aria-label={t("note")} aria-expanded={editing}
          onClick={() => { setDraft(note && !note.d ? note.text : ""); setEditing(!editing); }}>
          <NotebookPen size={18} />
        </button>
        <button className="icon-btn" aria-label={t("copy")} onClick={() => copy(`${verse.ar}\n\n${lang === "en" ? verse.en : verse.bn}\n— ${reference}`)}>
          <Copy size={18} />
        </button>
        <button className="icon-btn" aria-label={t("share")} onClick={share}><Share2 size={18} /></button>
        <Link className="icon-btn" aria-label={t("tafsir")} href={href(`/tafsir/${verse.s}/${verse.a}`)}><BookOpenText size={18} /></Link>
        <span role="status" className="small muted">{copied ? t("copied") : ""}</span>
      </div>

      {editing ? (
        <div className="stack">
          <textarea className="textarea" value={draft} maxLength={2000} placeholder={t("notePlaceholder")} aria-label={t("note")} onChange={(e) => setDraft(e.target.value)} />
          <div className="row">
            <button className="btn" onClick={() => { saveNote(key, draft); setEditing(false); }}>{t("save")}</button>
            <button className="btn ghost" onClick={() => setEditing(false)}>{t("cancel")}</button>
          </div>
        </div>
      ) : (
        note && !note.d && <p className="notice small">{note.text}</p>
      )}
    </article>
  );
});
