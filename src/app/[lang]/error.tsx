"use client";
import { useLocale } from "@/components/providers/LocaleProvider";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { t } = useLocale();
  return (
    <div className="container narrow page">
      <h1>{t("errorTitle")}</h1>
      <button className="btn" onClick={reset}>{t("retry")}</button>
    </div>
  );
}
