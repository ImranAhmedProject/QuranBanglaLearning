import { InfoPage } from "@/components/info/InfoPage";

import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/data-policy", "dataPolicy", ["ডেটা সংরক্ষণ, সিঙ্ক ও ডাউনলোড।", "Data storage, sync and export.", "سياسة البيانات."]);

export default async function Page({ params }: LangParams) {
  const { lang } = await pageContext(params);
  return <InfoPage lang={lang} id="data" path="/data-policy" title="dataPolicy" legal></InfoPage>;
}
