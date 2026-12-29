export interface Surah {
  n: number; slug: string; ar: string; name: string; bn: string;
  meaningBn: string; meaningEn: string; type: "meccan" | "medinan";
  count: number; juz: number; page: number;
}

export interface Verse {
  s: number; a: number; g: number;
  ar: string; bn: string; en: string; tr: string;
  j: number; p: number; h: number; r: number; sj?: boolean;
}

export interface VerseGroup { surah: Surah; verses: Verse[] }

export type DivisionKind = "juz" | "page" | "hizb" | "ruku";
export const DIVISION_COUNT: Record<DivisionKind, number> = { juz: 30, page: 604, hizb: 60, ruku: 556 };
