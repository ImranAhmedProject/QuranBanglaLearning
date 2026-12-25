import { PageHeader } from "@/components/common/PageHeader";
import { Dictionary } from "@/components/tools/Dictionary";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/dictionary", "dictionary", ["ইসলামি পরিভাষার বাংলা অভিধান।", "Glossary of Islamic terms in Bengali.", "معجم المصطلحات الإسلامية."]);

export default async function Page({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  return (
    <div className="container page">
      <PageHeader lang={lang} title={t("dictionary")} path="/dictionary" />
      <Dictionary />
    </div>
  );
}
