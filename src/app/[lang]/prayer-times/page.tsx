import { PageHeader } from "@/components/common/PageHeader";
import { PrayerTimes } from "@/components/tools/PrayerTimes";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/prayer-times", "prayerTimes", ["আপনার এলাকার আজকের নামাজের সময়সূচি।", "Today’s prayer times for your location.", "مواقيت الصلاة اليوم."]);

export default async function Page({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("prayerTimes")} path="/prayer-times" />
      <PrayerTimes />
    </div>
  );
}
