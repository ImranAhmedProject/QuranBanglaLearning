import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { pageContext, type LangParams } from "@/lib/page";
import { getContent } from "@/lib/quran/server";
import { pageMetadata } from "@/lib/seo";
import type { HadithBook, HadithSection } from "@/lib/server/hadith";

type Props = LangParams<{ collection: string }>;
const books = () => getContent<{ books: HadithBook[] }>("hadith-books").books;

export const generateStaticParams = () => books().map((b) => ({ collection: b.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, collection, pick } = await pageContext(params);
  const book = books().find((b) => b.id === collection);
  if (!book) return {};
  const title = lang === "bn" ? book.nameBn : book.nameEn;
  return pageMetadata(lang, `/hadith/${book.id}`, title, pick([`${title} — অধ্যায়ভিত্তিক বাংলা হাদিস।`, `${title}: browse by book, in Bengali.`, `${title}`]));
}

export default async function Page({ params }: Props) {
  const { lang, collection, t, href, n } = await pageContext(params);
  const book = books().find((b) => b.id === collection);
  if (!book) notFound();
  const sections = getContent<Record<string, HadithSection[]>>("hadith-sections")[book.id];
  return (
    <div className="container page">
      <PageHeader lang={lang} title={lang === "bn" ? book.nameBn : book.nameEn} path={`/hadith/${book.id}`} crumbs={[{ name: t("hadith"), path: "/hadith" }]} />
      <h2>{t("sections")}</h2>
      <ol className="plain cards">
        {sections.map((s) => (
          <li key={s.n}>
            <Link className="card stack" href={href(`/hadith/${book.id}/${s.n}`)}>
              <strong dir="ltr" lang="en">{s.n}. {s.name}</strong>
              <span className="muted small">{t("hadith")} {n(s.first)}–{n(s.last)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
