import { InfoPage } from "@/components/info/InfoPage";

import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/terms", "terms", ["ওয়েবসাইট ব্যবহারের শর্ত।", "Terms for using the website.", "شروط الاستخدام."]);

export default async function Page({ params }: LangParams) {
  const { lang } = await pageContext(params);
  return <InfoPage lang={lang} id="terms" path="/terms" title="terms" legal></InfoPage>;
}
