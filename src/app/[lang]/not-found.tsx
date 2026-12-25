"use client";
import Link from "next/link";
import { useLocale } from "@/components/providers/LocaleProvider";

export default function NotFound() {
  const { t, href } = useLocale();
  return (
    <div className="container narrow page">
      <h1>{t("notFound")}</h1>
      <div className="row">
        <Link className="btn" href={href("/")}>{t("backHome")}</Link>
        <Link className="btn ghost" href={href("/surah")}>{t("surahList")}</Link>
      </div>
    </div>
  );
}
