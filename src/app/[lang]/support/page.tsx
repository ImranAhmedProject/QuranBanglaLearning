import { InfoPage } from "@/components/info/InfoPage";
import { DonationCard } from "@/components/info/DonationCard";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/support", "support", ["সহায়তা নিন।", "Get support.", "الدعم."]);

export default async function Page({ params }: LangParams) {
  const { lang } = await pageContext(params);
  return <InfoPage lang={lang} id="support" path="/support" title="support"><DonationCard /></InfoPage>;
}
