// Friendly addresses such as /surafatiha or /surah-yasin.
const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const ARTICLE = /^(al|an|ar|as|at|ash|ad|az|adh|ath)-/;

export function findSurahByAlias<T extends { slug: string }>(alias: string, surahs: T[]): T | undefined {
  const key = letters(alias).replace(/^(surah|sura)/, "").replace(/h$/, "");
  if (!key) return undefined;
  const matches = (value: string) => letters(value).replace(/h$/, "") === key;
  return surahs.find((s) => matches(s.slug)) ?? surahs.find((s) => matches(s.slug.replace(ARTICLE, "")));
}
