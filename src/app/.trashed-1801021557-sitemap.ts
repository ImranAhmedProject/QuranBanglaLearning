import type { MetadataRoute } from "next";
import { localePath } from "@/lib/i18n/config";
import { getContent, getSurahs } from "@/lib/quran/server";
import { SITE_URL } from "@/lib/seo";
import { DIVISION_COUNT } from "@/lib/types";

export default function sitemap(): MetadataRoute.Sitemap {
  const range = (total: number) => Array.from({ length: total }, (_, i) => i + 1);
  const surahs = getSurahs();
  const sections = getContent<Record<string, { n: string }[]>>("hadith-sections");
  const paths = [
    "/", "/surah", "/juz", "/search", "/listen", "/hadith", "/topics", "/tafsir", "/ai-tafsir", "/dictionary", "/tajweed", "/exams",
    "/prayer-times", "/qibla", "/ramadan", "/planner", "/reading-plan", "/statistics",
    "/about", "/contact", "/help", "/faq", "/support", "/privacy", "/terms", "/cookie-policy", "/data-policy", "/account-deletion",
    ...surahs.map((s) => `/surah/${s.slug}`),
    ...range(DIVISION_COUNT.juz).map((n) => `/juz/${n}`),
    ...range(DIVISION_COUNT.page).map((n) => `/page/${n}`),
    ...getContent<{ slug: string }[]>("topics").map((t) => `/topics/${t.slug}`),
    ...Object.entries(sections).flatMap(([book, list]) => [`/hadith/${book}`, ...list.map((s) => `/hadith/${book}/${s.n}`)]),
    ...surahs.flatMap((s) => range(s.count).map((a) => `/tafsir/${s.n}/${a}`)),
  ];
  return paths.map((path) => ({
    url: SITE_URL + path,
    alternates: { languages: { bn: SITE_URL + path, en: SITE_URL + localePath("en", path), ar: SITE_URL + localePath("ar", path) } },
  }));
}
