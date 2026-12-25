import { PageHeader } from "@/components/common/PageHeader";
import { Planner } from "@/components/tools/Planner";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/planner", "planner", ["কুরআন খতমের দৈনিক পরিকল্পনা।", "A daily plan to complete the Quran.", "خطة يومية لختم القرآن."]);

export default async function Page({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("planner")} path="/planner" />
      <Planner />
    </div>
  );
}
