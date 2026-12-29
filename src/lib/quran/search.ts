import type { Surah, Verse } from "@/lib/types";

const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640]/g;

export const normalizeArabic = (text: string) =>
  text.replace(MARKS, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();

/** Uthmani spelling writes some long alefs as a tiny mark, so index both readings. */
const arabicForms = (text: string) =>
  `${normalizeArabic(text)}\n${normalizeArabic(text.replace(/\u0670/g, "ا"))}`;

export const toAsciiDigits = (text: string) =>
  text.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x9e6)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));

export const normalizeText = (text: string) => text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

export type SearchScope = "all" | "arabic" | "bengali" | "english";
export interface Hit { s: number; a: number; ar: string; bn: string; en: string }
export interface SearchResult { surahs: Surah[]; verses: Hit[]; total: number }

let arabicIndex: string[] | undefined;

export function matchSurahs(query: string, surahs: Surah[]): Surah[] {
  const q = normalizeText(toAsciiDigits(query));
  if (!q) return [];
  const latin = q.replace(/[^a-z]/g, "");
  const arabic = normalizeArabic(q);
  return surahs.filter(
    (s) =>
      String(s.n) === q ||
      normalizeText(`${s.bn} ${s.name} ${s.meaningBn} ${s.meaningEn}`).includes(q) ||
      (latin.length > 2 && s.slug.replace(/-/g, "").includes(latin)) ||
      (/[\u0600-\u06ff]/.test(q) && normalizeArabic(s.ar).includes(arabic)),
  );
}

export function searchQuran(
  query: string,
  verses: Verse[],
  surahs: Surah[],
  { scope = "all", surah = 0, limit = 30, offset = 0 }: { scope?: SearchScope; surah?: number; limit?: number; offset?: number } = {},
): SearchResult {
  const q = normalizeText(toAsciiDigits(query));
  const hit = (v: Verse): Hit => ({ s: v.s, a: v.a, ar: v.ar, bn: v.bn, en: v.en });
  const reference = /^(\d{1,3})\s*[:.]\s*(\d{1,3})$/.exec(q);
  if (reference) {
    const found = verses.filter((v) => v.s === Number(reference[1]) && v.a === Number(reference[2]));
    return { surahs: [], verses: found.map(hit), total: found.length };
  }
  if (q.length < 2) return { surahs: matchSurahs(q, surahs), verses: [], total: 0 };

  const isArabic = /[\u0600-\u06ff]/.test(q);
  const needle = isArabic ? normalizeArabic(q) : q;
  if (isArabic && (!arabicIndex || arabicIndex.length !== verses.length)) arabicIndex = verses.map((v) => arabicForms(v.ar));
  if (!needle) return { surahs: [], verses: [], total: 0 };

  const found = verses.filter((v, i) => {
    if (surah && v.s !== surah) return false;
    if (isArabic) return (scope === "all" || scope === "arabic") && arabicIndex![i].includes(needle);
    return (
      ((scope === "all" || scope === "bengali") && normalizeText(v.bn).includes(needle)) ||
      ((scope === "all" || scope === "english") && normalizeText(`${v.en}\n${v.tr}`).includes(needle))
    );
  });
  return { surahs: matchSurahs(q, surahs), verses: found.slice(offset, offset + limit).map(hit), total: found.length };
}
