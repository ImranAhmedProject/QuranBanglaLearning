import { PageHeader } from "@/components/common/PageHeader";
import { PlanPresets } from "@/components/tools/Planner";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/reading-plan", "readingPlan", ["৭ থেকে ৩৬৫ দিনের খতম পরিকল্পনা।", "Completion plans from 7 to 365 days.", "برامج ختم من ٧ إلى ٣٦٥ يومًا."]);

export default async function Page({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("readingPlan")} path="/reading-plan" />
      <PlanPresets />
    </div>
  );
}
