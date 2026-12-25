"use client";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useJson } from "@/components/reader/useJson";
import { intlLocale } from "@/lib/i18n/config";
import { saveNote, toggleBookmark } from "@/lib/library/actions";
import { live } from "@/lib/library/model";
import { useLibrary } from "@/lib/library/store";
import styles from "./Profile.module.css";

interface SurahLite { n: number; slug: string; bn: string; name: string }
interface Row { s: number; a: number; ar: string; bn: string; en: string }

export function GuestHint() {
  const { user, loading } = useAuth();
  const { t } = useLocale();
  return !user && !loading ? <p className="notice small">{t("guestNote")}</p> : null;
}

export function SavedList({ kind, surahs }: { kind: "bookmarks" | "notes"; surahs: SurahLite[] }) {
  const { t, lang, n, href } = useLocale();
  const bookmarks = useLibrary((l) => l.bookmarks);
  const notes = useLibrary((l) => l.notes);
  const entries = live<{ t: number; d?: boolean; text?: string }>(kind === "bookmarks" ? bookmarks : notes);
  const keys = entries.map(([key]) => key);
  const chunks = Array.from({ length: Math.ceil(keys.length / 100) }, (_, i) => `/api/verses?keys=${keys.slice(i * 100, i * 100 + 100).join(",")}`);
  const rows = new Map(Object.values(useJson<Row[]>(chunks)).flat().map((r) => [`${r.s}:${r.a}`, r]));

  return (
    <>
      <h1>{t(kind)}</h1>
      <GuestHint />
      {entries.length === 0 && <p className="notice">{t(kind === "bookmarks" ? "emptyBookmarks" : "emptyNotes")}</p>}
      {entries.map(([key, entry]) => {
        const [s, a] = key.split(":").map(Number);
        const row = rows.get(key);
        const surah = surahs[s - 1];
        if (!surah) return null;
        return (
          <article key={key} className={`card ${styles.entry}`}>
            <div className="row between">
              <Link href={href(`/surah/${surah.slug}#ayah-${a}`)}><strong>{t("surah")} {lang === "bn" ? surah.bn : surah.name} {n(s)}:{n(a)}</strong></Link>
              <button className="icon-btn" aria-label={`${t("remove")} ${key}`} onClick={() => (kind === "bookmarks" ? toggleBookmark(key) : saveNote(key, ""))}><Trash2 size={18} /></button>
            </div>
            {entry.text && <p className="notice">{entry.text}</p>}
            {row && <><p className={`arabic ${styles.ar}`} lang="ar">{row.ar}</p><p dir="ltr">{lang === "en" ? row.en : row.bn}</p></>}
            <small className="muted">{entry.t > 1 && new Date(entry.t).toLocaleDateString(intlLocale(lang))}</small>
          </article>
        );
      })}
    </>
  );
}

export function HistoryList({ surahs }: { surahs: SurahLite[] }) {
  const { t, lang, n, href } = useLocale();
  const history = useLibrary((l) => l.history);
  const entries = Object.entries(history).sort((a, b) => b[1].t - a[1].t);
  return (
    <>
      <h1>{t("history")}</h1>
      <GuestHint />
      {entries.length === 0 && <p className="notice">{t("emptyHistory")}</p>}
      {entries.map(([id, entry]) => {
        const surah = surahs[Number(id) - 1];
        return surah ? (
          <Link key={id} className="card row between" href={href(`/surah/${surah.slug}#ayah-${entry.a}`)}>
            <strong>{t("surah")} {lang === "bn" ? surah.bn : surah.name} · {t("ayah")} {n(entry.a)}</strong>
            <small className="muted">{new Date(entry.t).toLocaleString(intlLocale(lang), { dateStyle: "medium", timeStyle: "short" })}</small>
          </Link>
        ) : null;
      })}
    </>
  );
}
