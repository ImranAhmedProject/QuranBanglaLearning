import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { Reader } from "@/components/reader/Reader";
import { pageContext, type LangParams } from "@/lib/page";
import { getContent, getSurah, getVerse } from "@/lib/quran/server";
import { pageMetadata } from "@/lib/seo";
import type { Topic } from "../page";

type Props = LangParams<{ slug: string }>;
const find = (slug: string) => getContent<Topic[]>("topics").find((t) => t.slug === slug);

export const generateStaticParams = () => getContent<Topic[]>("topics").map((t) => ({ slug: t.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug, pick } = await pageContext(params);
  const topic = find(slug);
  if (!topic) return {};
  const title = lang === "bn" ? topic.bn : topic.en;
  return pageMetadata(lang, `/topics/${slug}`, title, pick([`${title} বিষয়ে কুরআনের আয়াত।`, `Quran ayahs about ${title}.`, `آيات حول ${title}.`]));
}

export default async function Page({ params }: Props) {
  const { lang, slug, t } = await pageContext(params);
  const topic = find(slug);
  if (!topic) notFound();
  const groups = topic.refs.flatMap((r) => {
    const verse = getVerse(r.s, r.a);
    return verse ? [{ surah: getSurah(r.s), verses: [verse] }] : [];
  });
  const captions = Object.fromEntries(topic.refs.filter((r) => r.note && lang === "bn").map((r) => [`${r.s}:${r.a}`, r.note!]));
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={lang === "bn" ? topic.bn : topic.en} path={`/topics/${slug}`} crumbs={[{ name: t("topics"), path: "/topics" }]} />
      <Reader groups={groups} bismillah={getVerse(1, 1)!.ar} captions={captions} />
    </div>
  );
}
