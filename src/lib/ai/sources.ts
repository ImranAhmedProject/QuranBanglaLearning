// Server-only: turns project data and the published tafsir/hadith datasets into verified, linkable sources.
import { z } from "zod";
import { getContent, getSurah, getVerse } from "@/lib/quran/server";
import { fetchEdition, fetchHadith, type HadithBook, type HadithSection } from "@/lib/server/hadith";
import { fetchTafsir, TAFSIR_SOURCES } from "@/lib/server/tafsir";
import type { Locale } from "@/lib/i18n/config";
import type { Verse } from "@/lib/types";
import type { Source } from "./protocol";
import { fold } from "./text";

export const TAFSIR_IDS = TAFSIR_SOURCES.map((s) => s.id) as [string, ...string[]];
export const HADITH_IDS = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"] as const;
export type HadithId = (typeof HADITH_IDS)[number];

const clip = (text: string, max: number) =>
  text.replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").replace(/\s+\n/g, "\n").trim().slice(0, max) + (text.length > max ? "…" : "");

export const surahName = (n: number, lang: Locale) => {
  const s = getSurah(n);
  return lang === "bn" ? s.bn : lang === "ar" ? s.ar : s.name;
};

export function verseSource(v: Verse, lang: Locale): Source {
  return {
    kind: "quran", s: v.s, a: v.a, slug: getSurah(v.s).slug, name: surahName(v.s, lang),
    ar: v.ar, text: lang === "bn" ? v.bn : lang === "en" ? v.en : "",
  };
}

/** The verse as the model sees it. Only text copied from /data goes in. */
export function verseBlock(v: Verse, lang: Locale, label = "VERIFIED QURAN") {
  const lines = [`[${label} (${getSurah(v.s).name} ${v.s}:${v.a})]`, `Arabic: ${v.ar}`];
  if (lang === "bn") lines.push(`Bengali translation: ${v.bn}`);
  if (lang !== "ar") lines.push(`English translation: ${v.en}`);
  return lines.join("\n");
}

export async function tafsirSource(source: string, surah: number, ayah: number, max = 2000): Promise<Source | null> {
  const book = TAFSIR_SOURCES.find((x) => x.id === source);
  if (!book || !getVerse(surah, ayah)) return null;
  const text = await fetchTafsir(book.id, surah, ayah);
  if (!text) return null;
  return { kind: "tafsir", s: surah, a: ayah, source: book.id, book: book.name, lang: book.lang, excerpt: clip(text, max) };
}

export const tafsirBlock = (t: Extract<Source, { kind: "tafsir" }>) =>
  `[TAFSIR — ${t.book} — ${t.s}:${t.a}] (published text, may be abridged)\n${t.excerpt}`;

const hadithShape = z.object({
  hadithnumber: z.number(),
  text: z.string().min(1),
  grades: z.array(z.object({ name: z.string(), grade: z.string() })).catch([]),
  reference: z.object({ book: z.number() }).partial().catch({}),
});

const books = () => getContent<{ books: HadithBook[]; grades: Record<string, string> }>("hadith-books");

function hadithSource(raw: unknown, id: HadithId, lang: Locale, needle?: string): Source | null {
  const parsed = hadithShape.safeParse(raw);
  if (!parsed.success) return null;
  const h = parsed.data;
  const book = books().books.find((b) => b.id === id)!;
  const section = String(h.reference.book ?? "");
  const known = getContent<Record<string, HadithSection[]>>("hadith-sections")[id]?.some((s) => s.n === section);
  const at = needle ? Math.max(0, fold(h.text).indexOf(needle) - 200) : 0;
  return {
    kind: "hadith", book: id, name: lang === "bn" ? book.nameBn : book.nameEn, number: h.hadithnumber,
    section: known ? section : null,
    grade: h.grades.slice(0, 2).map((g) => `${g.grade} (${g.name})`).join(", "),
    excerpt: clip((at ? "…" : "") + h.text.slice(at), 700),
  };
}

export const hadithBlock = (h: Extract<Source, { kind: "hadith" }>) =>
  `[HADITH — ${h.name} ${h.number}${h.grade ? ` — grade: ${h.grade}` : " — no grade in dataset"}]\n${h.excerpt}`;

/** Ranks hadith of one collection (Bengali edition): most query words first, then how much of the text is about them. */
export async function searchHadithBook(id: HadithId, query: string, lang: Locale, limit = 4): Promise<Source[]> {
  const book = books().books.find((b) => b.id === id)!;
  const words = [...new Set(fold(query).split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 2))];
  if (!words.length) return [];
  const needed = Math.ceil(words.length / 2);
  const all = await fetchEdition(book.edition);
  const ranked = [];
  for (const h of all) {
    if (typeof h.text !== "string" || !h.text) continue;
    const text = fold(h.text);
    let matched = 0;
    let mentions = 0;
    for (const word of words) {
      const found = Math.min(text.split(word).length - 1, 4);
      if (found) matched += 1;
      mentions += found;
    }
    // Density, so that a very long narration does not win just by repeating a word.
    if (matched >= needed) ranked.push({ h, score: matched * 1000 + (mentions / (1 + h.text.length / 600)) * 100 });
  }
  ranked.sort((x, y) => y.score - x.score);
  return ranked.slice(0, limit).flatMap(({ h }) => hadithSource(h, id, lang, words[0]) ?? []);
}

export async function hadithByNumber(id: HadithId, number: number, lang: Locale): Promise<Source | null> {
  const book = books().books.find((b) => b.id === id)!;
  return hadithSource(await fetchHadith(book.edition, number), id, lang);
}
