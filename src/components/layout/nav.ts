import type { MessageKey } from "@/lib/i18n/messages";

type Link = [path: string, label: MessageKey];

export const primaryLinks: Link[] = [["/surah", "quran"], ["/listen", "listen"], ["/hadith", "hadith"], ["/tafsir", "tafsir"], ["/topics", "topics"], ["/prayer-times", "prayerTimes"]];

export const linkGroups: { title: MessageKey; links: Link[] }[] = [
  { title: "quran", links: [["/surah", "surahList"], ["/juz", "juz"], ["/page/1", "page"], ["/hizb/1", "hizb"], ["/ruku/1", "ruku"], ["/listen", "listen"], ["/search", "search"]] },
  { title: "knowledge", links: [["/tafsir", "tafsir"], ["/ai-tafsir", "aiTafsir"], ["/hadith", "hadith"], ["/topics", "topics"], ["/dictionary", "dictionary"], ["/tajweed", "tajweed"], ["/exams", "exams"]] },
  { title: "quickAccess", links: [["/prayer-times", "prayerTimes"], ["/qibla", "qibla"], ["/ramadan", "ramadan"], ["/planner", "planner"], ["/reading-plan", "readingPlan"], ["/statistics", "statistics"], ["/profile", "profile"]] },
  { title: "about", links: [["/about", "about"], ["/contact", "contact"], ["/help", "help"], ["/faq", "faq"], ["/support", "support"]] },
  { title: "privacy", links: [["/privacy", "privacy"], ["/terms", "terms"], ["/cookie-policy", "cookiePolicy"], ["/data-policy", "dataPolicy"], ["/account-deletion", "accountDeletion"]] },
];
