"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";

/** UI guard only; the data itself is protected on the server by firestore.rules. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading, ready } = useAuth();
  const { t, href } = useLocale();
  if (!ready) return <p className="notice">{t("authOff")}</p>;
  if (loading) return <p role="status">{t("loading")}</p>;
  if (!user) {
    return (
      <div className="stack">
        <p className="notice">{t("needLogin")}</p>
        <div className="row"><Link className="btn" href={href("/login")}>{t("login")}</Link><Link className="btn ghost" href={href("/register")}>{t("register")}</Link></div>
      </div>
    );
  }
  return <>{children}</>;
}
