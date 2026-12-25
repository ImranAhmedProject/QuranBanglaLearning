import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { Reader } from "@/components/reader/Reader";
import { pageContext, type LangParams } from "@/lib/page";
import { getDivision, getVerse } from "@/lib/quran/server";
import { pageMetadata } from "@/lib/seo";
import { DIVISION_COUNT, type DivisionKind } from "@/lib/types";
import { JumpTo } from "./JumpTo";
import styles from "./Quran.module.css";

type Props = LangParams<{ number: string }>;

async function resolve(kind: DivisionKind, params: Props["params"]) {
  const context = await pageContext(params);
  const value = Number(context.number);
  if (!Number.isInteger(value) || value < 1 || value > DIVISION_COUNT[kind]) notFound();
  return { ...context, value, title: `${context.t(kind)} ${context.n(value)}` };
}

export const divisionMetadata = (kind: DivisionKind) => async ({ params }: Props) => {
  const { lang, value, title, t } = await resolve(kind, params);
  return pageMetadata(lang, `/${kind}/${value}`, title, `${title} — ${t("divisionsIntro")}`);
};

export async function DivisionView({ kind, params }: { kind: DivisionKind; params: Props["params"] }) {
  const { lang, value, title, t, href, n } = await resolve(kind, params);
  const total = DIVISION_COUNT[kind];
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={title} path={`/${kind}/${value}`} crumbs={[{ name: t("quran"), path: "/surah" }]} />
      <JumpTo base={`/${kind}`} total={total} value={value} label={t(kind)} />
      <Reader groups={getDivision(kind, value)} bismillah={getVerse(1, 1)!.ar} />
      <nav className={styles.pager}>
        {value > 1 && <Link href={href(`/${kind}/${value - 1}`)}><small>{t("previous")}</small><strong>{t(kind)} {n(value - 1)}</strong></Link>}
        {value < total && <Link href={href(`/${kind}/${value + 1}`)}><small>{t("next")}</small><strong>{t(kind)} {n(value + 1)}</strong></Link>}
      </nav>
    </div>
  );
}
