import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, BookText, CalendarCheck, Compass, GraduationCap, Headphones, Languages, Clock, Moon, ScrollText, Search, Sparkles } from "lucide-react";
import { NewsletterForm } from "@/components/forms/ContactForm";
import { AudioShowcase, ContinueReading, PlayAyahButton, ProgressCard } from "@/components/home/HomeClient";
import styles from "@/components/home/Home.module.css";
import { Planner } from "@/components/tools/Planner";
import { PrayerTimes } from "@/components/tools/PrayerTimes";
import type { MessageKey } from "@/lib/i18n/messages";
import { pageContext, type LangParams } from "@/lib/page";
import { getContent, getSurah, getVerse } from "@/lib/quran/server";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { fetchHadith } from "@/lib/server/hadith";
import type { Topic } from "./topics/page";

export const revalidate = 3600; // the daily ayah and hadith change with the date in Bangladesh

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang, pick } = await pageContext(params);
  const title = pick(["কুরআন বাংলা — বাংলা অনুবাদ, তিলাওয়াত ও তাফসির", "Quran Bangla — translation, recitation and tafsir", "القرآن الكريم — تلاوة وتفسير"]);
  const description = pick([
    "১১৪টি সূরা আরবি, বাংলা ও ইংরেজি অনুবাদ, শব্দে শব্দে অর্থ, অডিও, তাফসির, হাদিস ও নামাজের সময়।",
    "All 114 surahs with translations, word-by-word meaning, audio, tafsir, hadith and prayer times.",
    "سور القرآن الكريم مع التلاوة والتفسير.",
  ]);
  return { ...pageMetadata(lang, "/", title, description), title: { absolute: title } };
}

const quick: [string, MessageKey, typeof BookOpen][] = [
  ["/surah", "surahList", BookOpen], ["/juz", "juz", BookText], ["/listen", "listen", Headphones], ["/search", "search", Search],
  ["/prayer-times", "prayerTimes", Clock], ["/qibla", "qibla", Compass], ["/ramadan", "ramadan", Moon], ["/planner", "planner", CalendarCheck],
];
const knowledge: [string, MessageKey, typeof BookOpen][] = [
  ["/tafsir", "tafsir", ScrollText], ["/ai-tafsir", "aiTafsir", Sparkles], ["/tajweed", "tajweed", Languages],
  ["/dictionary", "dictionary", BookText], ["/exams", "exams", GraduationCap],
];
const featured = [1, 36, 67, 18, 55, 56, 112, 78];

/** Day number in Bangladesh time, so the daily ayah changes at local midnight. */
const bangladeshDay = () => Math.floor((Date.now() + 6 * 3600_000) / 86_400_000);

export default async function Home({ params }: LangParams) {
  const { lang, t, href, n } = await pageContext(params);
  const day = bangladeshDay();
  const pool = getContent<{ s: number; a: number }[]>("daily");
  const ref = pool[day % pool.length];
  const verse = getVerse(ref.s, ref.a)!;
  const surah = getSurah(verse.s);
  const hadith = await fetchHadith("ben-bukhari", (day % 500) + 1);
  const topics = getContent<Topic[]>("topics").slice(0, 10);
  const website = {
    "@context": "https://schema.org", "@type": "WebSite", name: "Quran Bangla", url: SITE_URL,
    potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/search?q={query}`, "query-input": "required name=query" },
  };

  return (
    <>
      <section className={styles.hero}>
        <div className={`container ${styles.copy}`}>
          <h1>{t("heroTitle")}</h1>
          <p>{t("heroText")}</p>
          <form className={styles.search} action={href("/search")} role="search">
            <input name="q" type="search" placeholder={t("searchPlaceholder")} aria-label={t("search")} />
            <button className="btn" aria-label={t("search")}><Search size={18} aria-hidden /> <span className={styles.searchText}>{t("search")}</span></button>
          </form>
        </div>
        <div className={styles.spreadWrap}>
          <div className={styles.spread}>
            <div className={styles.leaf}>
              <p className={`arabic ${styles.ar}`} lang="ar">{verse.ar}</p>
            </div>
            <div className={styles.leaf}>
              <h2 className={styles.label}>{t("todayAyah")}</h2>
              <p lang={lang === "en" ? "en" : "bn"} dir="ltr">{lang === "en" ? verse.en : verse.bn}</p>
              <p className="small">{t("surah")} {lang === "bn" ? surah.bn : lang === "ar" ? surah.ar : surah.name} {n(verse.s)}:{n(verse.a)}</p>
              <div className="row">
                <PlayAyahButton track={{ s: verse.s, a: verse.a, g: verse.g, title: `${surah.name} ${verse.s}:${verse.a}` }} />
                <Link className="btn ghost" href={href(`/surah/${surah.slug}#ayah-${verse.a}`)}>{t("readInSurah")}</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className={`container ${styles.body}`}>
        <div className={styles.two}><ContinueReading /><ProgressCard /></div>

        <section>
          <div className={styles.head}><h2>{t("featured")}</h2><Link className={styles.more} href={href("/surah")}>{t("surahsCount")}</Link></div>
          <ul className={`plain tiles ${styles.grid8}`}>
            {featured.map((id) => {
              const s = getSurah(id);
              return (
                <li key={id}>
                  <Link className={`card ${styles.tile}`} href={href(`/surah/${s.slug}`)}>
                    <span className="arabic" lang="ar" style={{ fontSize: "1.6rem" }}>{s.ar}</span>
                    <strong>{lang === "bn" ? s.bn : s.name}</strong>
                    <span className="small muted">{n(s.count)} {t("ayahs")}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <div className={styles.head}><h2>{t("quickAccess")}</h2></div>
          <ul className={`plain tiles ${styles.grid8}`}>
            {quick.map(([to, label, Icon]) => (
              <li key={to}><Link className={`card ${styles.tile}`} href={href(to)}><Icon aria-hidden /><strong>{t(label)}</strong></Link></li>
            ))}
          </ul>
        </section>

        <div className={styles.two}>
          <section className="stack">
            <h2>{t("topics")}</h2>
            <div className="row">
              {topics.map((topic) => <Link key={topic.slug} className="chip" href={href(`/topics/${topic.slug}`)}>{lang === "bn" ? topic.bn : topic.en}</Link>)}
            </div>
            <Link className={styles.more} href={href("/topics")}>{t("viewAll")}</Link>
          </section>
          <section className="card stack">
            <h2>{t("hadithToday")}</h2>
            {hadith?.text ? (
              <>
                <p lang="bn" dir="ltr">{hadith.text.length > 420 ? `${hadith.text.slice(0, 420)}…` : hadith.text}</p>
                <p className="small muted">{t("source")}: {lang === "bn" ? "সহীহ বুখারী" : "Sahih al-Bukhari"} {n(hadith.hadithnumber)}</p>
                <Link className={styles.more} href={href(`/hadith/bukhari/${hadith.reference.book}#h-${hadith.hadithnumber}`)}>{t("readMore")}</Link>
              </>
            ) : (
              <><p className="muted">{t("sourceUnavailable")}</p><Link className={styles.more} href={href("/hadith")}>{t("hadith")}</Link></>
            )}
          </section>
        </div>

        <div className={styles.two}>
          <section className="stack"><h2>{t("prayerTimes")}</h2><div className="card"><PrayerTimes compact /></div></section>
          <section className="stack"><h2>{t("planner")}</h2><Planner summary /></section>
        </div>

        <section className={styles.audio}>
          <h2>{t("audioSection")}</h2>
          <AudioShowcase />
        </section>

        <section>
          <div className={styles.head}><h2>{t("knowledge")}</h2></div>
          <ul className={`plain tiles ${styles.grid5}`}>
            {knowledge.map(([to, label, Icon]) => (
              <li key={to}><Link className={`card ${styles.tile}`} href={href(to)}><Icon aria-hidden /><strong>{t(label)}</strong></Link></li>
            ))}
          </ul>
        </section>

        <section className={styles.news}>
          <h2>{t("updates")}</h2>
          <p className="muted">{t("updatesText")}</p>
          <NewsletterForm />
        </section>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }} />
    </>
  );
}
