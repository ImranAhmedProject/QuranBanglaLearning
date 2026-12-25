import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";
import { getContent } from "@/lib/quran/server";

export interface Topic { slug: string; en: string; bn: string; refs: { s: number; a: number; note?: string }[] }

export const generateMetadata = metadataFor("/topics", "topics", ["বিষয় অনুযায়ী কুরআনের আয়াত।", "Quran ayahs arranged by topic.", "آيات القرآن حسب الموضوع."]);

export default async function Page({ params }: LangParams) {
  const { lang, t, href, n } = await pageContext(params);
  return (
    <div className="container page">
      <PageHeader lang={lang} title={t("topics")} path="/topics" />
      <ul className="plain cards">
        {getContent<Topic[]>("topics").map((topic) => (
          <li key={topic.slug}>
            <Link className="card stack" href={href(`/topics/${topic.slug}`)}>
              <h2>{lang === "bn" ? topic.bn : topic.en}</h2>
              <span className="muted small">{n(topic.refs.length)} {t("ayahs")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
