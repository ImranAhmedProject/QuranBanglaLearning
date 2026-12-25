import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import styles from "@/components/quran/Quran.module.css";
import { Reader } from "@/components/reader/Reader";
import { SurahProgress } from "@/components/reader/SurahProgress";
import { findSurahByAlias } from "@/lib/alias";
import { pageContext, type LangParams } from "@/lib/page";
import { getContent, getSurah, getSurahBySlug, getSurahs, getVerse, getVerses } from "@/lib/quran/server";
import { pageMetadata, SITE_URL } from "@/lib/seo";

type Props = LangParams<{ slug: string }>;
type Info = Record<string, { about?: string; usage?: string; ailment?: string }>;

export const generateStaticParams = () => getSurahs().map((s) => ({ slug: s.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug, pick, n } = await pageContext(params);
  const s = getSurahBySlug(slug);
  if (!s) return {};
  const title = pick([`সূরা ${s.bn} — বাংলা অনুবাদ ও তিলাওয়াত`, `Surah ${s.name} — translation and recitation`, `سورة ${s.ar}`]);
  const description = pick([
    `সূরা ${s.bn} (${s.meaningBn}), ${n(s.count)} আয়াত: আরবি, বাংলা ও ইংরেজি অনুবাদ, শব্দে শব্দে অর্থ, তাফসির ও অডিও।`,
    `Surah ${s.name} (${s.meaningEn}), ${n(s.count)} ayahs: Arabic, translation, word by word, tafsir and audio.`,
    `سورة ${s.ar}، ${n(s.count)} آية مع التفسير والتلاوة.`,
  ]);
  return pageMetadata(lang, `/surah/${s.slug}`, title, description);
}

export default async function SurahPage({ params }: Props) {
  const { lang, slug, t, href, n } = await pageContext(params);
  const surah = getSurahBySlug(slug);
  if (!surah) {
    const other = /^\d+$/.test(slug) ? getSurah(Number(slug)) : findSurahByAlias(slug, getSurahs());
    if (other) permanentRedirect(href(`/surah/${other.slug}`));
    notFound();
  }
  const info = getContent<Info>("surah-info")[surah.n];
  const name = lang === "bn" ? surah.bn : lang === "ar" ? surah.ar : surah.name;
  const [previous, next] = [getSurah(surah.n - 1), getSurah(surah.n + 1)];
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Chapter", name: `Surah ${surah.name}`, position: surah.n,
    isPartOf: { "@type": "Book", name: "Quran" }, url: SITE_URL + href(`/surah/${surah.slug}`), inLanguage: [lang, "ar"],
  };

  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={`${t("surah")} ${name}`} path={`/surah/${surah.slug}`} crumbs={[{ name: t("surahList"), path: "/surah" }]} />
      <div className={styles.intro}>
        <span className={`arabic ${styles.ar}`} lang="ar">{surah.ar}</span>
        <p>{lang === "bn" ? surah.meaningBn : surah.meaningEn}</p>
        <p className="small">
          {t(surah.type)} · {n(surah.count)} {t("ayahs")} · <Link href={href(`/juz/${surah.juz}`)}>{t("juz")} {n(surah.juz)}</Link>
        </p>
        <SurahProgress surah={surah.n} count={surah.count} />
      </div>
      {lang === "bn" && info && (
        <details className={styles.about}>
          <summary>{t("surahAbout")}</summary>
          <div>
            {info.about && <p>{info.about}</p>}
            {info.usage && <><h3>{t("virtue")}</h3><p>{info.usage}</p></>}
            {info.ailment && <><h3>{t("benefit")}</h3><p>{info.ailment}</p><p className="notice small">{t("medicalNote")}</p></>}
          </div>
        </details>
      )}
      <Reader groups={[{ surah, verses: getVerses(surah.n) }]} bismillah={getVerse(1, 1)!.ar} />
      <nav className={styles.pager} aria-label={t("surahNav")}>
        {previous && <Link href={href(`/surah/${previous.slug}`)}><small>{t("previous")}</small><strong>{lang === "bn" ? previous.bn : previous.name}</strong></Link>}
        {next && <Link href={href(`/surah/${next.slug}`)}><small>{t("next")}</small><strong>{lang === "bn" ? next.bn : next.name}</strong></Link>}
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  );
}
