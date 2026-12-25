import { InfoPage } from "@/components/info/InfoPage";

import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/help", "help", ["ওয়েবসাইট ব্যবহারের সহায়িকা।", "How to use the website.", "دليل الاستخدام."]);

export default async function Page({ params }: LangParams) {
  const { lang } = await pageContext(params);
  return <InfoPage lang={lang} id="help" path="/help" title="help"></InfoPage>;
}
