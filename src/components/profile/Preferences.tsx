"use client";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ReadingSettings } from "@/components/reader/ReadingSettings";
import { localePath, type Locale } from "@/lib/i18n/config";
import { setPrefs, useLibrary } from "@/lib/library/store";

const ACCENTS = ["", "#0e6e8c", "#35539e", "#8a3b5c", "#8a6a1f"];

export function Preferences({ methods }: { methods: { id: number; name: string }[] }) {
  const { t, lang } = useLocale();
  const prefs = useLibrary((l) => l.prefs);
  return (
    <>
      <h1>{t("preferences")}</h1>
      <section className="card stack">
        <h2>{t("theme")}</h2>
        <div className="row">
          {(["system", "light", "dark"] as const).map((value) => (
            <button key={value} className="chip" aria-pressed={prefs.theme === value} onClick={() => setPrefs({ theme: value })}>{t(value)}</button>
          ))}
        </div>
        <h3>{t("accent")}</h3>
        <div className="row">
          {ACCENTS.map((color) => (
            <button key={color} onClick={() => setPrefs({ accent: color })} aria-pressed={prefs.accent === color} aria-label={`${t("accent")} ${color || "#037c5d"}`}
              style={{ width: "2.75rem", height: "2.75rem", borderRadius: "50%", cursor: "pointer", background: color || "#037c5d", border: prefs.accent === color ? "4px solid var(--gold)" : "4px solid transparent" }} />
          ))}
          <input type="color" aria-label={t("accent")} value={prefs.accent || "#037c5d"} onChange={(e) => setPrefs({ accent: e.target.value })} />
        </div>
        <label className="field">{t("language")}
          <select className="select" value={lang} onChange={(e) => window.location.assign(localePath(e.target.value as Locale, "/profile/preferences"))}>
            <option value="bn">বাংলা</option><option value="en">English</option><option value="ar">العربية</option>
          </select>
        </label>
      </section>
      <section className="card stack">
        <h2>{t("readingPrefs")}</h2>
        <ReadingSettings />
        <label className="field">{t("goalMinutes")}
          <input className="input" type="number" min={1} max={600} value={prefs.dailyGoalMin} onChange={(e) => setPrefs({ dailyGoalMin: Math.min(600, Math.max(1, Number(e.target.value) || 1)) })} />
        </label>
        <label className="field">{t("method")}
          <select className="select" value={prefs.prayerMethod} onChange={(e) => setPrefs({ prayerMethod: Number(e.target.value) })}>
            {methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
      </section>
    </>
  );
}
