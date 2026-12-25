import { Statistics } from "@/components/profile/Statistics";
import { liteSurahs } from "@/lib/quran/lite";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/profile/statistics", "statistics", ["আপনার ব্যক্তিগত পেজ।", "Your personal page.", "صفحتك الشخصية."], false);

export default async function Page({ params }: LangParams) {
  const { t } = await pageContext(params);
  return (
    <>
      <h1>{t("statistics")}</h1>
      <Statistics surahs={liteSurahs()} />
    </>
  );
}
