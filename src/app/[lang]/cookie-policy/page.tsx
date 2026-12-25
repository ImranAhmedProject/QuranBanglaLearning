import { InfoPage } from "@/components/info/InfoPage";

import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/cookie-policy", "cookiePolicy", ["কুকি ও ব্রাউজার স্টোরেজ।", "Cookies and browser storage.", "ملفات الارتباط."]);

export default async function Page({ params }: LangParams) {
  const { lang } = await pageContext(params);
  return <InfoPage lang={lang} id="cookies" path="/cookie-policy" title="cookiePolicy" legal></InfoPage>;
}
