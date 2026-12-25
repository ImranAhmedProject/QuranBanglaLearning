import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";
import { getSurahs } from "@/lib/quran/server";

export const generateMetadata = metadataFor("/tafsir", "tafsir", ["প্রকাশিত তাফসির গ্রন্থ থেকে আয়াতভিত্তিক তাফসির।", "Ayah-by-ayah tafsir from published books.", "تفسير القرآن من الكتب المعتمدة."]);

export default async function Page({ params }: LangParams) {
  const { lang, t, href, n } = await pageContext(params);
  return (
    <div className="container page">
      <PageHeader lang={lang} title={t("tafsir")} path="/tafsir" />
      <ul className="plain tiles">
        {getSurahs().map((s) => (
          <li key={s.n}><Link className="card stack" href={href(`/tafsir/${s.n}/1`)}><strong>{n(s.n)}. {lang === "bn" ? s.bn : lang === "ar" ? s.ar : s.name}</strong></Link></li>
        ))}
      </ul>
    </div>
  );
}
