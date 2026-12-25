"use client";
import { RECITERS } from "@/components/audio/AudioProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { MessageKey } from "@/lib/i18n/messages";
import { setPrefs, useLibrary } from "@/lib/library/store";

export const EXTRA_LANGUAGES = [
  ["ur", "اردو"], ["es", "Español"], ["fr", "Français"], ["id", "Bahasa Indonesia"],
  ["ru", "Русский"], ["sv", "Svenska"], ["tr", "Türkçe"], ["zh", "中文"],
] as const;

const toggles: [("bn" | "en" | "tr" | "wbw" | "tajweed" | "hifz"), MessageKey][] = [
  ["bn", "showBn"], ["en", "showEn"], ["tr", "showTr"], ["wbw", "showWbw"], ["tajweed", "showTajweed"], ["hifz", "showHifz"],
];

export function ReadingSettings() {
  const { t, lang, n } = useLocale();
  const prefs = useLibrary((l) => l.prefs);
  return (
    <div className="stack">
      <label className="field">{t("arabicSize")}: {n(prefs.arabicSize)}
        <input type="range" min={26} max={56} step={2} value={prefs.arabicSize} onChange={(e) => setPrefs({ arabicSize: Number(e.target.value) })} />
      </label>
      <label className="field">{t("textSize")}: {n(prefs.textSize)}
        <input type="range" min={14} max={26} value={prefs.textSize} onChange={(e) => setPrefs({ textSize: Number(e.target.value) })} />
      </label>
      <label className="field">{t("arabicFont")}
        <select className="select" value={prefs.arabicFont} onChange={(e) => setPrefs({ arabicFont: e.target.value as "uthmani" | "system" })}>
          <option value="uthmani">{t("fontUthmani")}</option>
          <option value="system">{t("fontSystem")}</option>
        </select>
      </label>
      <div>
        {toggles.map(([key, label]) => (
          <label key={key} className="check">{t(label)}
            <input type="checkbox" checked={prefs[key]} onChange={(e) => setPrefs({ [key]: e.target.checked })} />
          </label>
        ))}
      </div>
      <label className="field">{t("extraTranslation")}
        <select className="select" value={prefs.extraLang} onChange={(e) => setPrefs({ extraLang: e.target.value })}>
          <option value="">{t("none")}</option>
          {EXTRA_LANGUAGES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      <label className="field">{t("reciter")}
        <select className="select" value={prefs.reciter} onChange={(e) => setPrefs({ reciter: e.target.value })}>
          {RECITERS.map((r) => <option key={r.id} value={r.id}>{lang === "bn" ? r.bn : r.name}</option>)}
        </select>
      </label>
      <label className="field">{t("speed")}
        <select className="select" value={prefs.rate} onChange={(e) => setPrefs({ rate: Number(e.target.value) })}>
          {[0.75, 1, 1.25, 1.5, 2].map((v) => <option key={v} value={v}>{v}×</option>)}
        </select>
      </label>
      <label className="field">{t("repeat")}
        <select className="select" value={prefs.repeat} onChange={(e) => setPrefs({ repeat: Number(e.target.value) })}>
          {[1, 2, 3, 5, 10, 0].map((v) => <option key={v} value={v}>{v ? `${n(v)}×` : "∞"}</option>)}
        </select>
      </label>
      <label className="check">{t("autoNext")}
        <input type="checkbox" checked={prefs.autoNext} onChange={(e) => setPrefs({ autoNext: e.target.checked })} />
      </label>
    </div>
  );
}
