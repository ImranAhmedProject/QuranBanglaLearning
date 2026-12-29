import { connection } from "next/server";
import { PageHeader } from "@/components/common/PageHeader";
import { AiChat } from "@/components/tools/AiChat";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";
import { getSurahs } from "@/lib/quran/server";

export const generateMetadata = metadataFor("/ai-tafsir", "aiTafsir", ["আয়াত বোঝার জন্য AI সহায়ক।", "An AI study assistant for understanding ayahs.", "مساعد لفهم الآيات."]);

export default async function Page({ params }: LangParams) {
  await connection(); // read the server key at request time, not at build time
  const { lang, t } = await pageContext(params);
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("aiTafsir")} path="/ai-tafsir" />
      <AiChat surahs={getSurahs().map(({ n, bn, name, ar, count }) => ({ n, bn, name, ar, count }))} configured={Boolean(process.env.GEMINI_API_KEY)} />
    </div>
  );
}
