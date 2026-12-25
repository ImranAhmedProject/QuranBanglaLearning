import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/common/Loading";
import { num, type Locale } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/translate";
import { PageHeader } from "@/components/common/PageHeader";
import { pageContext, type LangParams } from "@/lib/page";
import { getContent } from "@/lib/quran/server";
import { pageMetadata } from "@/lib/seo";
import { fetchSection, type HadithBook, type HadithSection } from "@/lib/server/hadith";

type Props = LangParams<{ collection: string; section: string }>;

function find(collection: string, section: string) {
  const data = getContent<{ books: HadithBook[]; grades: Record<string, string> }>("hadith-books");
  const book = data.books.find((b) => b.id === collection);
  const list = book ? getContent<Record<string, HadithSection[]>>("hadith-sections")[book.id] : [];
  const index = list.findIndex((s) => s.n === section);
  return book && index >= 0 ? { book, list, index, grades: data.grades } : null;
}

// Rendered per request so a temporary outage of the source is never cached.

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, collection, section, pick } = await pageContext(params);
  const found = find(collection, section);
  if (!found) return {};
  const title = `${lang === "bn" ? found.book.nameBn : found.book.nameEn} — ${found.list[found.index].name}`;
  return pageMetadata(lang, `/hadith/${collection}/${section}`, title, pick([`${title} এর হাদিস।`, `Hadith from ${title}.`, title]));
}

export default async function Page({ params }: Props) {
  const { lang, collection, section, t, href } = await pageContext(params);
  const found = find(collection, section);
  if (!found) notFound();
  const { book, list, index, grades } = found;
  const bookName = lang === "bn" ? book.nameBn : book.nameEn;
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={list[index].name} path={`/hadith/${book.id}/${section}`}
        crumbs={[{ name: t("hadith"), path: "/hadith" }, { name: bookName, path: `/hadith/${book.id}` }]} />
      <Suspense key={`${book.id}-${section}`} fallback={<Loading />}>
        <HadithList lang={lang} edition={book.edition} section={section} grades={grades} />
      </Suspense>
      <nav className="row between">
        {index > 0 ? <Link className="btn ghost" href={href(`/hadith/${book.id}/${list[index - 1].n}`)}>{t("previous")}</Link> : <span />}
        {index < list.length - 1 && <Link className="btn ghost" href={href(`/hadith/${book.id}/${list[index + 1].n}`)}>{t("next")}</Link>}
      </nav>
    </div>
  );
}

async function HadithList({ lang, edition, section, grades }: { lang: Locale; edition: string; section: string; grades: Record<string, string> }) {
  const t = translator(lang);
  const hadiths = await fetchSection(edition, section);
  if (!hadiths) return <p className="notice" role="alert">{t("sourceUnavailable")}</p>;
  return (
    <>
      {hadiths.filter((h) => h.text).map((h) => (
        <article key={h.hadithnumber} id={`h-${h.hadithnumber}`} className="card stack">
          <h2>{t("hadith")} {num(lang, h.hadithnumber)}</h2>
          <p lang="bn" dir="ltr">{h.text}</p>
          {h.grades?.length > 0 && (
            <p className="small muted">{t("grade")}: {h.grades.slice(0, 3).map((g) => `${lang === "bn" ? (grades[g.grade] ?? g.grade) : g.grade} (${g.name})`).join(", ")}</p>
          )}
        </article>
      ))}
    </>
  );
}
