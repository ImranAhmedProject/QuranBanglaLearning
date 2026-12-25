"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import books from "@data/content/hadith-books.json";
import topics from "@data/content/topics.json";
import { addSearch } from "@/lib/library/actions";
import { update, useLibrary } from "@/lib/library/store";
import { matchSurahs, normalizeText, type SearchResult, type SearchScope } from "@/lib/quran/search";
import type { Surah } from "@/lib/types";
import styles from "./Search.module.css";

interface HadithResult { total: number; results: { number: number; section: number; text: string }[] }

function highlight(text: string, query: string): ReactNode {
  const at = query.length > 1 ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return text;
  return <>{text.slice(0, at)}<mark>{text.slice(at, at + query.length)}</mark>{text.slice(at + query.length)}</>;
}

export function SearchClient({ surahs, initial }: { surahs: Surah[]; initial: string }) {
  const { t, lang, href, n } = useLocale();
  const [query, setQuery] = useState(initial);
  const [tab, setTab] = useState<"quran" | "hadith">("quran");
  const [scope, setScope] = useState<SearchScope>("all");
  const [surah, setSurah] = useState(0);
  const [book, setBook] = useState("bukhari");
  const [response, setResponse] = useState<{ key: string; quran?: SearchResult; hadith?: HadithResult; failed?: boolean }>({ key: "" });
  const [limit, setLimit] = useState(1);
  const recent = useLibrary((l) => l.searches);
  const q = query.trim();
  const key = `${tab}|${q}|${scope}|${surah}|${book}|${limit}`;

  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        if (tab === "hadith") {
          const res = await fetch(`/api/hadith-search?${new URLSearchParams({ book, q })}`, { signal: controller.signal });
          if (!res.ok) throw new Error();
          setResponse({ key, hadith: await res.json() });
        } else {
          const pages = await Promise.all(
            Array.from({ length: limit }, async (_, i) => {
              const res = await fetch(`/api/search?${new URLSearchParams({ q, scope, surah: String(surah), offset: String(i * 30) })}`, { signal: controller.signal });
              if (!res.ok) throw new Error();
              return (await res.json()) as SearchResult;
            }),
          );
          setResponse({ key, quran: { ...pages[0], verses: pages.flatMap((p) => p.verses) } });
        }
        addSearch(q);
      } catch {
        if (!controller.signal.aborted) setResponse({ key, failed: true });
      }
    }, 450);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [key, q, tab, scope, surah, book, limit]);

  const loading = q.length >= 2 && response.key !== key;
  const data = q.length >= 2 ? response : { key: "" };
  const suggestions = q ? matchSurahs(q, surahs).slice(0, 6) : [];
  const matched = q.length > 1 ? topics.filter((x) => normalizeText(`${x.bn} ${x.en}`).includes(normalizeText(q))) : [];

  return (
    <div className="stack">
      <input className={`input ${styles.box}`} type="search" autoFocus value={query} placeholder={t("searchPlaceholder")} aria-label={t("search")}
        onChange={(e) => { setQuery(e.target.value); setLimit(1); }} />
      <div className="row">
        <button className="chip" aria-pressed={tab === "quran"} onClick={() => setTab("quran")}>{t("searchQuranTab")}</button>
        <button className="chip" aria-pressed={tab === "hadith"} onClick={() => setTab("hadith")}>{t("hadithSearch")}</button>
        {tab === "quran" ? (
          <>
            <select className="select" aria-label={t("language")} value={scope} onChange={(e) => setScope(e.target.value as SearchScope)}>
              <option value="all">{t("searchAll")}</option><option value="arabic">{t("searchArabic")}</option>
              <option value="bengali">{t("searchBengali")}</option><option value="english">{t("searchEnglish")}</option>
            </select>
            <select className="select" aria-label={t("surah")} value={surah} onChange={(e) => setSurah(Number(e.target.value))}>
              <option value={0}>{t("allSurahs")}</option>
              {surahs.map((s) => <option key={s.n} value={s.n}>{n(s.n)}. {lang === "bn" ? s.bn : s.name}</option>)}
            </select>
          </>
        ) : (
          <select className="select" aria-label={t("book")} value={book} onChange={(e) => setBook(e.target.value)}>
            {books.books.map((b) => <option key={b.id} value={b.id}>{lang === "bn" ? b.nameBn : b.nameEn}</option>)}
          </select>
        )}
      </div>

      {!q && recent.length > 0 && (
        <section className="stack">
          <div className="row between"><h2>{t("recent")}</h2><button className="btn ghost" onClick={() => update(() => ({ searches: [] }))}>{t("clear")}</button></div>
          <div className="row">{recent.map((term) => <button key={term} className="chip" onClick={() => setQuery(term)}>{term}</button>)}</div>
        </section>
      )}

      {suggestions.length > 0 && tab === "quran" && (
        <section className="row" aria-label={t("suggestions")}>
          {suggestions.map((s) => <Link key={s.n} className="chip" href={href(`/surah/${s.slug}`)}>{t("surah")} {lang === "bn" ? s.bn : lang === "ar" ? s.ar : s.name}</Link>)}
        </section>
      )}
      {matched.length > 0 && (
        <section className="row" aria-label={t("topicResults")}>
          {matched.map((x) => <Link key={x.slug} className="chip" href={href(`/topics/${x.slug}`)}>{lang === "bn" ? x.bn : x.en}</Link>)}
        </section>
      )}

      <p role="status" className="muted">
        {loading ? t("loading") : data.failed ? t("sourceUnavailable") : data.quran ? `${n(data.quran.total)} ${t("results")}` : data.hadith ? `${n(data.hadith.total)} ${t("results")}` : ""}
      </p>
      {!loading && (data.quran?.total === 0 || data.hadith?.total === 0) && suggestions.length === 0 && <p className="notice">{t("noResults")}</p>}

      <ul className={`plain stack ${styles.results} ${loading ? styles.dim : ""}`}>
        {tab === "quran" && data.quran?.verses.map((v) => (
          <li key={`${v.s}:${v.a}`}>
            <Link className="card stack" href={href(`/surah/${surahs[v.s - 1].slug}#ayah-${v.a}`)}>
              <strong>{t("surah")} {lang === "bn" ? surahs[v.s - 1].bn : surahs[v.s - 1].name} {n(v.s)}:{n(v.a)}</strong>
              <span className={`arabic ${styles.ar}`} lang="ar">{v.ar}</span>
              <span lang={lang === "en" ? "en" : "bn"} dir="ltr">{highlight(lang === "en" || scope === "english" ? v.en : v.bn, q)}</span>
            </Link>
          </li>
        ))}
        {tab === "hadith" && data.hadith?.results.map((h) => (
          <li key={h.number}>
            <Link className="card stack" href={href(`/hadith/${book}/${h.section}#h-${h.number}`)}>
              <strong>{t("hadith")} {n(h.number)}</strong>
              <span lang="bn" dir="ltr">{highlight(h.text, q)}…</span>
            </Link>
          </li>
        ))}
      </ul>
      {tab === "quran" && data.quran && data.quran.verses.length < data.quran.total && limit < 10 && (
        <button className="btn ghost" onClick={() => setLimit(limit + 1)}>{t("loadMore")}</button>
      )}
    </div>
  );
}
