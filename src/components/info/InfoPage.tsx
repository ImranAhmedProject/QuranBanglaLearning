import type { ReactNode } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { pages, type PageId } from "@/content/pages";
import type { Locale } from "@/lib/i18n/config";
import type { MessageKey } from "@/lib/i18n/messages";
import { translator } from "@/lib/i18n/translate";
import { SITE } from "@/lib/site";
import styles from "./Info.module.css";

interface Props { lang: Locale; id: PageId; path: string; title: MessageKey; legal?: boolean; children?: ReactNode }

export function InfoPage({ lang, id, path, title, legal, children }: Props) {
  const t = translator(lang);
  const textLang = lang === "bn" ? "bn" : "en";
  const blocks = pages[id][textLang];
  const faq = id === "faq";
  const jsonLd = faq && {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: blocks.map((b) => ({ "@type": "Question", name: b.h, acceptedAnswer: { "@type": "Answer", text: b.p.join(" ") } })),
  };
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t(title)} path={path} intro={legal ? `${t("lastUpdated")}: ${SITE.legalUpdated}` : undefined} />
      {lang === "ar" && <p className="notice">هذه الصفحة متوفرة بالإنجليزية.</p>}
      <div className={styles.body} lang={textLang} dir="ltr">
        {blocks.map((block) =>
          faq ? (
            <details key={block.h} className={styles.faq}>
              <summary>{block.h}</summary>
              {block.p.map((p) => <p key={p}>{p}</p>)}
            </details>
          ) : (
            <section key={block.h}>
              <h2>{block.h}</h2>
              {block.p.map((p) => <p key={p}>{p}</p>)}
            </section>
          ),
        )}
      </div>
      {children}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
    </div>
  );
}
