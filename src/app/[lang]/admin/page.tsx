import { PageHeader } from "@/components/common/PageHeader";
import { Admin } from "@/components/tools/Admin";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/admin", "admin", ["অ্যাডমিন প্যানেল।", "Administration.", "لوحة الإدارة."], false);

export default async function Page({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("admin")} path="/admin" />
      <Admin />
    </div>
  );
}
