import { InfoPage } from "@/components/info/InfoPage";

import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/privacy", "privacy", ["কোন তথ্য রাখা হয় ও কীভাবে ব্যবহার হয়।", "What data is kept and how it is used.", "سياسة الخصوصية."]);

export default async function Page({ params }: LangParams) {
  const { lang } = await pageContext(params);
  return <InfoPage lang={lang} id="privacy" path="/privacy" title="privacy" legal></InfoPage>;
}
