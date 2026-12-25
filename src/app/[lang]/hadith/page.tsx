import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";
import { getContent } from "@/lib/quran/server";
import type { HadithBook } from "@/lib/server/hadith";

export const generateMetadata = metadataFor("/hadith", "hadith", [
  "সিহাহ সিত্তাহর হাদিস বাংলায় পড়ুন।", "Read the six major hadith collections in Bengali.", "كتب الحديث الستة.",
]);

export default async function Page({ params }: LangParams) {
  const { lang, t, href, n } = await pageContext(params);
  return (
    <div className="container page">
      <PageHeader lang={lang} title={t("hadith")} path="/hadith" />
      <p><Link className="btn ghost" href={href("/search")}>{t("hadithSearch")}</Link></p>
      <ul className="plain cards">
        {getContent<{ books: HadithBook[] }>("hadith-books").books.map((b) => (
          <li key={b.id}>
            <Link className="card stack" href={href(`/hadith/${b.id}`)}>
              <h2>{lang === "bn" ? b.nameBn : b.nameEn}</h2>
              <span className="muted small">{lang === "bn" ? b.compilerBn : ""} {n(b.total)} {t("hadith")}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="small muted">{t("source")}: github.com/fawazahmed0/hadith-api</p>
    </div>
  );
}
