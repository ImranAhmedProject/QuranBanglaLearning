import { PageHeader } from "@/components/common/PageHeader";
import { Ramadan } from "@/components/tools/Ramadan";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/ramadan", "ramadan", ["রমজান কাউন্টডাউন, সেহরি-ইফতার ও তারাবীহ ট্র্যাকার।", "Ramadan countdown, suhoor and iftar times, taraweeh tracker.", "رمضان: العد التنازلي ومتابعة التراويح."]);

export default async function Page({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("ramadan")} path="/ramadan" />
      <Ramadan />
    </div>
  );
}
