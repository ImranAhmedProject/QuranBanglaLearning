import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";
import { getDivision } from "@/lib/quran/server";

export const generateMetadata = metadataFor("/juz", "juz", ["৩০ পারা অনুযায়ী কুরআন পড়ুন।", "Read the Quran by its 30 juz.", "اقرأ القرآن حسب الأجزاء الثلاثين."]);

export default async function Page({ params }: LangParams) {
  const { lang, t, href, n } = await pageContext(params);
  return (
    <div className="container page">
      <PageHeader lang={lang} title={t("juz")} intro={t("divisionsIntro")} path="/juz" crumbs={[{ name: t("quran"), path: "/surah" }]} />
      <ul className="plain cards">
        {Array.from({ length: 30 }, (_, i) => {
          const first = getDivision("juz", i + 1)[0];
          const name = lang === "bn" ? first.surah.bn : lang === "ar" ? first.surah.ar : first.surah.name;
          return (
            <li key={i}>
              <Link className="card stack" href={href(`/juz/${i + 1}`)}>
                <h2>{t("juz")} {n(i + 1)}</h2>
                <span className="muted small">{t("startsAt")}: {name} {n(first.surah.n)}:{n(first.verses[0].a)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
