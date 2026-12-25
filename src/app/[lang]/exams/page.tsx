import { PageHeader } from "@/components/common/PageHeader";
import { Exams } from "@/components/tools/Exams";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/exams", "exams", ["প্রকাশিত কুরআন পরীক্ষা।", "Published Quran exams.", "اختبارات القرآن المنشورة."]);

export default async function Page({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("exams")} path="/exams" />
      <Exams />
    </div>
  );
}
