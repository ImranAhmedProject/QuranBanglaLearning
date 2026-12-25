import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/common/Loading";
import { PageHeader } from "@/components/common/PageHeader";
import type { Locale } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/translate";
import { TafsirPicker } from "@/components/quran/TafsirPicker";
import { pageContext, type LangParams } from "@/lib/page";
import { getSurah, getSurahs, getVerse } from "@/lib/quran/server";
import { pageMetadata } from "@/lib/seo";
import { fetchTafsir, TAFSIR_SOURCES } from "@/lib/server/tafsir";

type Props = LangParams<{ surah: string; ayah: string }> & { searchParams: Promise<{ source?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, surah, ayah, pick, n } = await pageContext(params);
  const verse = getVerse(Number(surah), Number(ayah));
  if (!verse) return {};
  const s = getSurah(verse.s);
  const title = pick([`তাফসির: সূরা ${s.bn} ${n(verse.s)}:${n(verse.a)}`, `Tafsir of ${s.name} ${verse.s}:${verse.a}`, `تفسير ${s.ar} ${n(verse.a)}`]);
  return pageMetadata(lang, `/tafsir/${verse.s}/${verse.a}`, title, verse[lang === "en" ? "en" : "bn"].slice(0, 160));
}

export default async function Page({ params, searchParams }: Props) {
  const { lang, surah, ayah, t, href, n } = await pageContext(params);
  const verse = getVerse(Number(surah), Number(ayah));
  if (!verse) notFound();
  const s = getSurah(verse.s);
  const wanted = (await searchParams).source;
  const source = TAFSIR_SOURCES.find((x) => x.id === wanted) ?? TAFSIR_SOURCES.find((x) => x.lang === lang)!;
  const name = lang === "bn" ? s.bn : lang === "ar" ? s.ar : s.name;
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={`${t("tafsir")}: ${name} ${n(verse.s)}:${n(verse.a)}`} path={`/tafsir/${verse.s}/${verse.a}`} crumbs={[{ name: t("tafsir"), path: "/tafsir" }]} />
      <TafsirPicker surahs={getSurahs().map(({ n, name, bn, count }) => ({ n, name, bn, count }))} sources={TAFSIR_SOURCES}
        surah={verse.s} ayah={verse.a} source={source.id} />
      <div className="card stack">
        <p className="arabic" lang="ar" style={{ fontSize: "2rem", textAlign: "right" }}>{verse.ar}</p>
        <p lang="bn" dir="ltr">{verse.bn}</p>
        <p lang="en" dir="ltr" className="muted">{verse.en}</p>
        <Link href={href(`/surah/${s.slug}#ayah-${verse.a}`)} className="btn ghost">{t("surah")} {name}</Link>
      </div>
      <article className="card stack" lang={source.lang} dir={source.lang === "ar" ? "rtl" : "ltr"}>
        <h2>{source.name}</h2>
        <Suspense key={`${source.id}-${verse.g}`} fallback={<Loading />}>
          <TafsirText lang={lang} source={source.id} surah={verse.s} ayah={verse.a} />
        </Suspense>
        <p className="small muted">{t("source")}: github.com/spa5k/tafsir_api</p>
      </article>
      <nav className="row between">
        {verse.a > 1 ? <Link className="btn ghost" href={href(`/tafsir/${verse.s}/${verse.a - 1}?source=${source.id}`)}>{t("previous")}</Link> : <span />}
        {verse.a < s.count && <Link className="btn ghost" href={href(`/tafsir/${verse.s}/${verse.a + 1}?source=${source.id}`)}>{t("next")}</Link>}
      </nav>
    </div>
  );
}

async function TafsirText({ lang, source, surah, ayah }: { lang: Locale; source: string; surah: number; ayah: number }) {
  const t = translator(lang);
  const text = await fetchTafsir(source, surah, ayah);
  if (text === null) return <p className="notice" role="alert">{t("sourceUnavailable")}</p>;
  if (!text) return <p className="notice">{t("noTafsir")}</p>;
  return <>{text.split(/\n+/).map((paragraph, i) => <p key={i}>{paragraph}</p>)}</>;
}
