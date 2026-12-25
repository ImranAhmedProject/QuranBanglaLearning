import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/translate";
import { SITE_URL } from "@/lib/seo";
import styles from "./PageHeader.module.css";

export interface Crumb { name: string; path: string }

export function PageHeader({ lang, title, intro, crumbs = [], path }: { lang: Locale; title: string; intro?: string; crumbs?: Crumb[]; path: string }) {
  const trail = [{ name: translator(lang)("home"), path: "/" }, ...crumbs, { name: title, path }];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: SITE_URL + localePath(lang, c.path) })),
  };
  return (
    <header className={styles.header}>
      <nav aria-label="Breadcrumb">
        <ol className={styles.crumbs}>
          {trail.map((c, i) => (
            <li key={c.path}>
              {i === trail.length - 1 ? <span aria-current="page">{c.name}</span> : <Link href={localePath(lang, c.path)}>{c.name}</Link>}
            </li>
          ))}
        </ol>
      </nav>
      <h1>{title}</h1>
      {intro && <p className="muted">{intro}</p>}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </header>
  );
}
