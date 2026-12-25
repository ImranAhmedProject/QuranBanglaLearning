import { PageHeader } from "@/components/common/PageHeader";
import { SearchClient } from "@/components/search/SearchClient";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";
import { getSurahs } from "@/lib/quran/server";

export const generateMetadata = metadataFor("/search", "search", [
  "আরবি, বাংলা বা ইংরেজিতে কুরআন ও হাদিসে খুঁজুন।", "Search the Quran and hadith in Arabic, Bengali or English.", "ابحث في القرآن والحديث.",
]);

export default async function Page({ params, searchParams }: LangParams & { searchParams: Promise<{ q?: string }> }) {
  const { lang, t } = await pageContext(params);
  const { q } = await searchParams;
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("search")} path="/search" />
      <SearchClient surahs={getSurahs()} initial={typeof q === "string" ? q.slice(0, 100) : ""} />
    </div>
  );
}
