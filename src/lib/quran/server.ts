// Server-only access to the bundled, validated data in /data.
import fs from "node:fs";
import path from "node:path";
import type { DivisionKind, Surah, Verse, VerseGroup } from "@/lib/types";

const cache = new Map<string, unknown>();

function read<T>(file: string): T {
  let value = cache.get(file);
  if (value === undefined) {
    value = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", file), "utf8"));
    cache.set(file, value);
  }
  return value as T;
}

export const getSurahs = () => read<Surah[]>("quran/surahs.json");
export const getSurah = (n: number) => getSurahs()[n - 1];
export const getSurahBySlug = (slug: string) => getSurahs().find((s) => s.slug === slug);
export const getVerses = (n: number) => read<Verse[]>(`quran/verses/${n}.json`);
export const getVerse = (s: number, a: number): Verse | undefined => (getSurah(s) ? getVerses(s)[a - 1] : undefined);
export const getContent = <T>(name: string) => read<T>(`content/${name}.json`);

let all: Verse[] | undefined;
export const getAllVerses = () => (all ??= getSurahs().flatMap((s) => getVerses(s.n)));

const divisionOf: Record<DivisionKind, (v: Verse) => number> = {
  juz: (v) => v.j,
  page: (v) => v.p,
  hizb: (v) => Math.ceil(v.h / 4),
  ruku: (v) => v.r,
};

export function groupBySurah(verses: Verse[]): VerseGroup[] {
  const groups: VerseGroup[] = [];
  for (const verse of verses) {
    const last = groups.at(-1);
    if (last?.surah.n === verse.s) last.verses.push(verse);
    else groups.push({ surah: getSurah(verse.s), verses: [verse] });
  }
  return groups;
}

export const getDivision = (kind: DivisionKind, n: number) =>
  groupBySurah(getAllVerses().filter((v) => divisionOf[kind](v) === n));
