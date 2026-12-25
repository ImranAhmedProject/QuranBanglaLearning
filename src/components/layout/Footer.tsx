import Image from "next/image";
import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/translate";
import { linkGroups } from "./nav";
import styles from "./Footer.module.css";

export function Footer({ lang }: { lang: Locale }) {
  const t = translator(lang);
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <span className={styles.mark}><Image src="/icons/icon-192.png" alt="Quran Bangla" width={56} height={56} /></span>
          <strong>{t("brand")}</strong>
          <p>{t("tagline")}</p>
        </div>
        {linkGroups.map((group) => (
          <nav key={group.title} aria-label={t(group.title)}>
            <h2>{t(group.title)}</h2>
            <ul className="plain">
              {group.links.map(([to, label]) => <li key={to}><Link href={localePath(lang, to)}>{t(label)}</Link></li>)}
            </ul>
          </nav>
        ))}
        <p className={styles.note}>{t("footerNote")}</p>
      </div>
    </footer>
  );
}
