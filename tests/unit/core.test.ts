import { describe, expect, it } from "vitest";
import surahs from "@data/quran/surahs.json";
import { createLimiter } from "@/lib/ai/limiter";
import { findSurahByAlias } from "@/lib/alias";
import { ramadanStatus } from "@/lib/hijri";
import { localePath, stripLocale } from "@/lib/i18n/config";
import { emptyLibrary, hydrate, live, mergeLibraries } from "@/lib/library/model";
import { bestStreak, completedSurahs, currentStreak } from "@/lib/library/stats";
import { planPortion } from "@/lib/plan";
import { qiblaBearing } from "@/lib/qibla";
import { matchSurahs, normalizeArabic, searchQuran } from "@/lib/quran/search";
import { getAllVerses, getDivision, getSurahs, getVerse } from "@/lib/quran/server";
import { tajweedSegments } from "@/lib/quran/tajweed";
import { DIVISION_COUNT } from "@/lib/types";

describe("quran data", () => {
  it("has 114 surahs and 6236 ayahs", () => {
    expect(getSurahs()).toHaveLength(114);
    expect(getAllVerses()).toHaveLength(6236);
    expect(getVerse(2, 255)?.p).toBe(42);
    expect(getVerse(1, 8)).toBeUndefined();
    expect(getVerse(115, 1)).toBeUndefined();
  });
  it("divides the mushaf without losing ayahs", () => {
    for (const kind of ["juz", "hizb"] as const) {
      const total = Array.from({ length: DIVISION_COUNT[kind] }, (_, i) => getDivision(kind, i + 1))
        .flat().reduce((sum, g) => sum + g.verses.length, 0);
      expect(total).toBe(6236);
    }
    expect(getDivision("juz", 30)[0].surah.n).toBe(78);
    expect(getDivision("page", 1)[0].verses).toHaveLength(7);
  });
});

describe("search", () => {
  const search = (q: string) => searchQuran(q, getAllVerses(), getSurahs());
  it("finds an ayah by reference in Bengali digits", () => {
    expect(search("২:২৫৫").verses[0]).toMatchObject({ s: 2, a: 255 });
  });
  it("ignores Arabic vowel marks, including the small alef", () => {
    expect(search("الرحمن").total).toBeGreaterThan(40);
    expect(search("العالمين").total).toBeGreaterThan(40);
    expect(normalizeArabic("ٱلۡحَمۡدُ")).toBe("الحمد");
  });
  it("searches Bengali and English text", () => {
    expect(search("ধৈর্য").total).toBeGreaterThan(10);
    expect(search("patience").total).toBeGreaterThan(10);
  });
  it("matches surah names", () => {
    expect(matchSurahs("ইয়াসীন", getSurahs()).length + matchSurahs("yasin", getSurahs()).length).toBeGreaterThan(0);
    expect(matchSurahs("الكهف", getSurahs())[0].n).toBe(18);
  });
});

describe("tajweed", () => {
  it("never changes the text it colours", () => {
    for (const verse of getAllVerses()) {
      expect(tajweedSegments(verse.ar).map((s) => s.text).join("")).toBe(verse.ar);
    }
  });
  it("marks qalqalah and ghunnah", () => {
    expect(tajweedSegments(getVerse(112, 3)!.ar).some((s) => s.rule === "qalqalah")).toBe(true);
    expect(tajweedSegments(getVerse(114, 6)!.ar).some((s) => s.rule === "ghunnah")).toBe(true);
  });
});

describe("urls", () => {
  it("resolves friendly surah names", () => {
    expect(findSurahByAlias("surafatiha", surahs)?.slug).toBe("al-fatihah");
    expect(findSurahByAlias("surah-yasin", surahs)?.slug).toBe("ya-sin");
    expect(findSurahByAlias("suraikhlas", surahs)?.slug).toBe("al-ikhlas");
    expect(findSurahByAlias("sura", surahs)).toBeUndefined();
  });
  it("adds and removes language prefixes", () => {
    expect(localePath("bn", "/surah")).toBe("/surah");
    expect(localePath("ar", "/")).toBe("/ar");
    expect(stripLocale("/en/surah/ya-sin")).toBe("/surah/ya-sin");
  });
});

describe("library", () => {
  it("merges two devices and keeps deletions", () => {
    const phone = hydrate({ bookmarks: { "1:1": { t: 5 }, "2:2": { t: 1 } }, activity: { "2026-01-01": 100 } });
    const cloud = hydrate({ bookmarks: { "1:1": { t: 9, d: true }, "3:3": { t: 2 } }, activity: { "2026-01-01": 40 } });
    const merged = mergeLibraries(phone, cloud);
    expect(live(merged.bookmarks).map(([k]) => k).sort()).toEqual(["2:2", "3:3"]);
    expect(merged.activity["2026-01-01"]).toBe(100);
  });
  it("repairs partial saved data", () => {
    expect(hydrate({ prefs: { theme: "dark" } as never }).prefs.reciter).toBe(emptyLibrary().prefs.reciter);
    expect(hydrate(null).taraweeh.days).toEqual({});
  });
  it("counts streaks and completed surahs", () => {
    const activity = { "2026-03-01": 90, "2026-03-02": 90, "2026-03-03": 90, "2026-03-05": 90 };
    expect(bestStreak(activity)).toBe(3);
    expect(currentStreak(activity, new Date(2026, 2, 6))).toBe(1);
    expect(currentStreak(activity, new Date(2026, 2, 8))).toBe(0);
    expect(completedSurahs({ "112:1": 1, "112:2": 1, "112:3": 1, "112:4": 1 }, [{ n: 112, count: 4 }])).toEqual([112]);
  });
});

describe("utilities", () => {
  it("splits the mushaf across a plan", () => {
    expect(planPortion(30, 0)).toMatchObject({ from: 1, to: 20 });
    expect(planPortion(30, 29).to).toBe(604);
    expect(planPortion(30, 30).complete).toBe(true);
    let next = 1;
    for (let i = 0; i < 45; i++) {
      const { from, to } = planPortion(45, i);
      expect(from).toBe(next);
      next = to + 1;
    }
    expect(next).toBe(605);
  });
  it("points from Dhaka to the west-north-west", () => {
    expect(qiblaBearing(23.81, 90.41)).toBeGreaterThan(275);
    expect(qiblaBearing(23.81, 90.41)).toBeLessThan(280);
  });
  it("finds the next Ramadan", () => {
    const status = ramadanStatus(new Date(2027, 0, 1));
    expect(status.inRamadan).toBe(false);
    expect(status.daysUntil).toBeGreaterThan(30);
    expect(status.daysUntil).toBeLessThan(50);
  });
  it("limits requests per window", () => {
    const hit = createLimiter(1000);
    expect(hit("a", 2, 0).ok).toBe(true);
    expect(hit("a", 2, 10).remaining).toBe(0);
    expect(hit("a", 2, 20).ok).toBe(false);
    expect(hit("a", 2, 2000).ok).toBe(true);
  });
});
