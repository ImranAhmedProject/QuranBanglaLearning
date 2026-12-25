import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { SurahList } from "@/components/quran/SurahList";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";
import { getSurahs } from "@/lib/quran/server";

export const generateMetadata = metadataFor("/surah", "surahList", [
  "১১৪টি সূরা: আরবি, বাংলা ও ইংরেজি অনুবাদ, তিলাওয়াত ও শব্দে শব্দে অর্থ।",
  "All 114 surahs with Arabic, translations, recitation and word-by-word meaning.",
  "سور القرآن الكريم مع الترجمة والتلاوة.",
]);

export default async function Page({ params }: LangParams) {
  const { lang, t, href } = await pageContext(params);
  return (
    <div className="container page">
      <PageHeader lang={lang} title={t("surahList")} path="/surah" />
      <div className="row">
        <Link className="chip" href={href("/juz")}>{t("juz")}</Link>
        <Link className="chip" href={href("/page/1")}>{t("page")}</Link>
        <Link className="chip" href={href("/hizb/1")}>{t("hizb")}</Link>
        <Link className="chip" href={href("/ruku/1")}>{t("ruku")}</Link>
      </div>
      <SurahList surahs={getSurahs()} />
    </div>
  );
}
