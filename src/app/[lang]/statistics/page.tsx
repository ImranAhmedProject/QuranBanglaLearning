import { PageHeader } from "@/components/common/PageHeader";
import { Statistics } from "@/components/profile/Statistics";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";
import { liteSurahs } from "@/lib/quran/lite";

export const generateMetadata = metadataFor("/statistics", "statistics", ["আপনার কুরআন পড়ার পরিসংখ্যান।", "Your Quran reading statistics.", "إحصاءات قراءتك."]);

export default async function Page({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("statistics")} path="/statistics" />
      <Statistics surahs={liteSurahs()} />
    </div>
  );
}
