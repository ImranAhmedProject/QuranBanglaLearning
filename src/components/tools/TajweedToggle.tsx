"use client";
import { useLocale } from "@/components/providers/LocaleProvider";
import { setPrefs, useLibrary } from "@/lib/library/store";

export function TajweedToggle() {
  const { t } = useLocale();
  const on = useLibrary((l) => l.prefs.tajweed);
  return <button className="chip" aria-pressed={on} onClick={() => setPrefs({ tajweed: !on })}>{t("turnOn")}</button>;
}
