// Server-only: checks what the model wrote against the bundled Quran before the UI presents it.
import { getSurah, getSurahs, getVerse, getVerses } from "@/lib/quran/server";
import type { Locale } from "@/lib/i18n/config";
import type { Verse } from "@/lib/types";
import type { Warning } from "./protocol";
import { arabicSkeleton, toAsciiDigits } from "./text";

const REF = /(\d{1,3})\s*[:：]\s*(\d{1,3})(?!\d)(?:\s*[-–—]\s*(\d{1,3})(?!\d))?/g;

/** Verses the answer cites by number that really exist. */
export function citedVerses(answer: string, limit = 8): Verse[] {
  const found = new Map<string, Verse>();
  for (const m of toAsciiDigits(answer).matchAll(REF)) {
    const s = Number(m[1]);
    const from = Number(m[2]);
    const to = Math.min(Number(m[3] ?? m[2]), from + 4);
    for (let a = from; a <= to && found.size < limit; a++) {
      const verse = getVerse(s, a);
      if (verse) found.set(`${s}:${a}`, verse);
    }
  }
  return [...found.values()];
}

function hasInvalidReference(answer: string) {
  for (const bracket of toAsciiDigits(answer).matchAll(/[(\[（]([^()[\]（）]{1,60})[)\]）]/g)) {
    for (const m of bracket[1].matchAll(REF)) {
      const surah = getSurah(Number(m[1]));
      const last = Number(m[3] ?? m[2]);
      if (!surah || Number(m[2]) < 1 || Number(m[2]) > surah.count || last > surah.count) return true;
    }
  }
  return false;
}

let quran: string[] | undefined;
const surahSkeletons = () => (quran ??= getSurahs().map((s) => arabicSkeleton(getVerses(s.n).map((v) => v.ar).join(" "))));

/** True when a passage presented as Quranic Arabic cannot be found in the Quran. */
function hasUnverifiedArabic(answer: string, lang: Locale) {
  const passages = [...answer.matchAll(/[﴿]([^﴾﴿]+)[﴾]/g)].map((m) => m[1]);
  if (lang !== "ar") {
    for (const line of answer.replace(/[﴿][^﴾﴿]+[﴾]/g, "").split("\n")) {
      const arabic = line.match(/[\u0621-\u064a]/g)?.length ?? 0;
      const letters = line.match(/\p{L}/gu)?.length ?? 0;
      if (arabic > letters * 0.8 && line.trim().split(/\s+/).length >= 4) passages.push(line);
    }
  }
  return passages
    .flatMap((p) => p.split(/…|\.{3}|۝|[0-9٠-٩]+/))
    .map(arabicSkeleton)
    .some((needle) => needle.length >= 6 && !surahSkeletons().some((surah) => surah.includes(needle)));
}

export function checkAnswer(answer: string, lang: Locale): Warning[] {
  const warnings: Warning[] = [];
  if (hasInvalidReference(answer)) warnings.push("unverified_reference");
  if (hasUnverifiedArabic(answer, lang)) warnings.push("unverified_arabic");
  return warnings;
}
