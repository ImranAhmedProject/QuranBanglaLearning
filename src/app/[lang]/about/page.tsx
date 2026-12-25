import { InfoPage } from "@/components/info/InfoPage";

import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/about", "about", ["কুরআন বাংলা, এর উৎস ও প্রকাশক সম্পর্কে।", "About Quran Bangla, its sources and publisher.", "عن الموقع ومصادره."]);

export default async function Page({ params }: LangParams) {
  const { lang } = await pageContext(params);
  return <InfoPage lang={lang} id="about" path="/about" title="about"></InfoPage>;
}
