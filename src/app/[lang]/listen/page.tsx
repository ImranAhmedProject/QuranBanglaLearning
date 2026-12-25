import { PageHeader } from "@/components/common/PageHeader";
import { ListenList } from "@/components/quran/ListenList";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";
import { getSurahs } from "@/lib/quran/server";

export const generateMetadata = metadataFor("/listen", "listen", [
  "প্রিয় ক্বারীর কণ্ঠে ১১৪টি সূরার তিলাওয়াত শুনুন।", "Listen to all 114 surahs from well-known reciters.", "استمع إلى تلاوة السور.",
]);

export default async function Page({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  return (
    <div className="container page">
      <PageHeader lang={lang} title={t("audioSection")} path="/listen" />
      <ListenList surahs={getSurahs()} />
    </div>
  );
}
