import { PageHeader } from "@/components/common/PageHeader";
import { Qibla } from "@/components/tools/Qibla";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/qibla", "qibla", ["যেকোনো জায়গা থেকে কিবলার দিক।", "Find the Qibla direction from anywhere.", "اتجاه القبلة."]);

export default async function Page({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("qibla")} path="/qibla" />
      <Qibla />
    </div>
  );
}
