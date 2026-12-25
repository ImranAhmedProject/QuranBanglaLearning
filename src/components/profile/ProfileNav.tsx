"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { stripLocale } from "@/lib/i18n/config";
import type { MessageKey } from "@/lib/i18n/messages";
import styles from "./Profile.module.css";

const items: [string, MessageKey][] = [
  ["/profile", "overview"], ["/profile/edit", "editProfile"], ["/profile/security", "security"], ["/profile/preferences", "preferences"],
  ["/profile/bookmarks", "bookmarks"], ["/profile/notes", "notes"], ["/profile/history", "history"], ["/profile/statistics", "statistics"], ["/profile/settings", "settings"],
];

export function ProfileNav() {
  const { t, href } = useLocale();
  const { user, syncFailed, ready, loading } = useAuth();
  const path = stripLocale(usePathname()).replace(/^\/bn(?=\/|$)/, "") || "/";
  return (
    <aside className={styles.side}>
      <div className={styles.who}>
        <span className={styles.avatar}>{(user?.displayName || user?.email || "?").slice(0, 1).toUpperCase()}</span>
        <div>
          <strong>{user?.displayName || t("profile")}</strong>
          <small className="muted">{user?.email}</small>
          {!user && ready && !loading && <Link href={href("/login")} className={styles.signin}>{t("login")}</Link>}
        </div>
      </div>
      {syncFailed && <p className="notice small" role="alert">{t("syncFailed")}</p>}
      <nav className={styles.nav}>
        {items.map(([to, label]) => <Link key={to} href={href(to)} aria-current={path === to ? "page" : undefined}>{t(label)}</Link>)}
      </nav>
    </aside>
  );
}
