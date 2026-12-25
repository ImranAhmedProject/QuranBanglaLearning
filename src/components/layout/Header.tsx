"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Search, Sun, User, X, House, BookOpen, Headphones } from "lucide-react";
import { useRef } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { localePath, stripLocale, type Locale } from "@/lib/i18n/config";
import { setPrefs } from "@/lib/library/store";
import { linkGroups, primaryLinks } from "./nav";
import styles from "./Header.module.css";

export function Header() {
  const { lang, t, href } = useLocale();
  const { user } = useAuth();
  const path = stripLocale(usePathname()).replace(/^\/bn(?=\/|$)/, "") || "/";
  const drawer = useRef<HTMLDialogElement>(null);
  const active = (to: string) => (to === "/" ? path === "/" : path.startsWith(to)) ? "page" as const : undefined;

  const toggleTheme = () => {
    const theme = document.documentElement.dataset.theme;
    const dark = theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    setPrefs({ theme: dark ? "light" : "dark" });
  };

  const language = (
    <select className={styles.language} value={lang} aria-label={t("language")}
      onChange={(e) => window.location.assign(localePath(e.target.value as Locale, path) + window.location.search)}>
      <option value="bn">বাংলা</option>
      <option value="en">English</option>
      <option value="ar">العربية</option>
    </select>
  );

  const tabs = [
    ["/", t("home"), House], ["/surah", t("quran"), BookOpen], ["/listen", t("listen"), Headphones], ["/search", t("search"), Search], ["/profile", t("tabProfile"), User],
  ] as const;

  return (
    <>
      <header className={styles.header}>
        <div className={styles.inner}>
          <Link href={href("/")} className={styles.brand}>
            <span className={styles.mark}><Image src="/icons/icon-192.png" alt="" width={34} height={34} priority /></span>
            <span>{t("brand")}</span>
          </Link>
          <nav className={styles.nav} aria-label={t("menu")}>
            {primaryLinks.map(([to, label]) => <Link key={to} href={href(to)} aria-current={active(to)}>{t(label)}</Link>)}
          </nav>
          <div className={styles.actions}>
            <Link href={href("/search")} className="icon-btn" aria-label={t("search")}><Search size={20} /></Link>
            <button className="icon-btn" onClick={toggleTheme} aria-label={t("theme")}>
              <Sun size={20} className={styles.sun} /><Moon size={20} className={styles.moon} />
            </button>
            <span className={styles.wide}>{language}</span>
            {user ? (
              <details className={`${styles.account} ${styles.wide}`} onClick={(e) => { if ((e.target as HTMLElement).closest("a")) e.currentTarget.open = false; }}>
                <summary aria-label={t("profile")}>{(user.displayName || user.email || "?").slice(0, 1).toUpperCase()}</summary>
                <div>
                  <Link href={href("/profile")}>{t("profile")}</Link>
                  <Link href={href("/profile/bookmarks")}>{t("bookmarks")}</Link>
                  <Link href={href("/profile/settings")}>{t("settings")}</Link>
                </div>
              </details>
            ) : (
              <Link href={href("/login")} className={`${styles.signin} ${styles.wide}`}>{t("login")}</Link>
            )}
            <button className={`icon-btn ${styles.burger}`} onClick={() => drawer.current?.showModal()} aria-label={t("menu")}><Menu size={22} /></button>
          </div>
        </div>
      </header>

      <dialog ref={drawer} className={styles.drawer} aria-label={t("menu")}
        onClick={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) e.currentTarget.close(); }}>
        <div className={styles.drawerBody}>
          <div className="row between">{language}<button className="icon-btn" onClick={() => drawer.current?.close()} aria-label={t("close")}><X /></button></div>
          <Link href={href(user ? "/profile" : "/login")} className="btn">{user ? t("profile") : t("login")}</Link>
          {linkGroups.map((group) => (
            <section key={group.title}>
              <h3>{t(group.title)}</h3>
              <div className={styles.drawerLinks}>
                {group.links.map(([to, label]) => <Link key={to} href={href(to)} aria-current={active(to)}>{t(label)}</Link>)}
              </div>
            </section>
          ))}
        </div>
      </dialog>

      <nav className={styles.tabbar} aria-label={t("menu")}>
        {tabs.map(([to, label, Icon]) => (
          <Link key={to} href={href(to)} aria-current={active(to)}><Icon size={21} /><span>{label}</span></Link>
        ))}
      </nav>
    </>
  );
}
