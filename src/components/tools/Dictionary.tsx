"use client";
import { useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import words from "@data/content/dictionary.json";
import { normalizeText } from "@/lib/quran/search";

export function Dictionary() {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const list = words.filter((w) => normalizeText(`${w.term} ${w.meaning}`).includes(normalizeText(query)));
  return (
    <div className="stack">
      <input className="input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("terms2")} aria-label={t("terms2")} />
      {list.length === 0 && <p className="notice">{t("noResults")}</p>}
      <dl className="cards" style={{ margin: 0 }} lang="bn" dir="ltr">
        {list.map((w) => (
          <div key={w.term} className="card"><dt style={{ fontWeight: 600, color: "var(--link)" }}>{w.term}</dt><dd style={{ margin: 0 }}>{w.meaning}</dd></div>
        ))}
      </dl>
    </div>
  );
}
