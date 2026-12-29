import type { Surah } from "@/lib/types";

/** Audio queue for a whole surah, computed without downloading its text. */
export function surahTracks(surah: Surah, surahs: Surah[], fullSurahAudio: boolean) {
  const before = surahs.slice(0, surah.n - 1).reduce((sum, s) => sum + s.count, 0);
  const length = fullSurahAudio ? 1 : surah.count;
  return Array.from({ length }, (_, i) => ({ s: surah.n, a: i + 1, g: before + i + 1, title: `${surah.name} ${surah.n}:${i + 1}` }));
}
