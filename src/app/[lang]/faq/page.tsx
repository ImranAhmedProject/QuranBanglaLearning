import { InfoPage } from "@/components/info/InfoPage";

import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/faq", "faq", ["সাধারণ প্রশ্ন ও উত্তর।", "Frequently asked questions.", "الأسئلة الشائعة."]);

export default async function Page({ params }: LangParams) {
  const { lang } = await pageContext(params);
  return <InfoPage lang={lang} id="faq" path="/faq" title="faq"></InfoPage>;
}
