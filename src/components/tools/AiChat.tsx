"use client";
import { Mic, Volume2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { MessageKey } from "@/lib/i18n/messages";
import { intlLocale } from "@/lib/i18n/config";

interface Turn { role: "user" | "model"; text: string }
interface Recognition {
  lang: string; start: () => void;
  onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

const errors: Record<string, MessageKey> = { not_configured: "aiNotConfigured", limit_reached: "aiLimit" };
const noSubscribe = () => () => {};

export function AiChat({ surahs, configured }: { surahs: { n: number; bn: string; name: string; count: number }[]; configured: boolean }) {
  const { t, lang, n } = useLocale();
  const { user } = useAuth();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [surah, setSurah] = useState(0);
  const [ayah, setAyah] = useState(1);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const canListen = useSyncExternalStore(noSubscribe, () => "SpeechRecognition" in window || "webkitSpeechRecognition" in window, () => false);
  const canSpeak = useSyncExternalStore(noSubscribe, () => "speechSynthesis" in window, () => false);

  const ask = async () => {
    const text = question.trim();
    if (text.length < 2 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const token = user ? await user.getIdToken() : null;
      const res = await fetch("/api/ai-tafsir", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ question: text, lang, history: turns.slice(-6), ...(surah ? { s: surah, a: ayah } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) return setError(errors[data.error] ?? "aiFailed");
      setTurns((all) => [...all, { role: "user", text }, { role: "model", text: data.answer }]);
      setRemaining(data.remaining);
      setQuestion("");
    } catch {
      setError("aiFailed");
    } finally {
      setBusy(false);
    }
  };

  const listen = () => {
    const w = window as SpeechWindow;
    const Api = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Api) return;
    const recognition = new Api();
    recognition.lang = intlLocale(lang);
    recognition.onresult = (e) => setQuestion(e.results[0][0].transcript);
    recognition.onend = () => setListening(false);
    setListening(true);
    recognition.start();
  };

  const speak = (text: string) => {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = intlLocale(lang);
    speechSynthesis.speak(utterance);
  };

  return (
    <div className="stack">
      <p className="notice">{t("aiIntro")}</p>
      {!configured && <p className="notice" role="alert">{t("aiNotConfigured")}</p>}
      <div aria-live="polite" className="stack">
        {turns.map((turn, i) => (
          <div key={i} className="card stack" style={turn.role === "user" ? { background: "var(--soft)" } : undefined}>
            <strong>{t(turn.role === "user" ? "question" : "answer")}</strong>
            <p style={{ whiteSpace: "pre-wrap" }}>{turn.text}</p>
            {turn.role === "model" && canSpeak && <button className="btn ghost" onClick={() => speak(turn.text)}><Volume2 size={16} /> {t("speak")}</button>}
          </div>
        ))}
      </div>
      <div className="row">
        <label className="row">{t("aiContext")}
          <select className="select" value={surah} onChange={(e) => { setSurah(Number(e.target.value)); setAyah(1); }}>
            <option value={0}>{t("none")}</option>
            {surahs.map((s) => <option key={s.n} value={s.n}>{n(s.n)}. {lang === "bn" ? s.bn : s.name}</option>)}
          </select>
        </label>
        {surah > 0 && (
          <select className="select" aria-label={t("ayah")} value={ayah} onChange={(e) => setAyah(Number(e.target.value))}>
            {Array.from({ length: surahs[surah - 1].count }, (_, i) => <option key={i} value={i + 1}>{n(i + 1)}</option>)}
          </select>
        )}
      </div>
      <textarea className="textarea" value={question} maxLength={1000} placeholder={t("aiPlaceholder")} aria-label={t("aiPlaceholder")} onChange={(e) => setQuestion(e.target.value)} />
      <div className="row">
        <button className="btn" onClick={ask} disabled={busy || !configured || question.trim().length < 2}>{busy ? t("thinking") : t("ask")}</button>
        {canListen && <button className="btn ghost" onClick={listen} disabled={listening}><Mic size={16} /> {t("voiceInput")}</button>}
        {remaining !== null && <span className="small muted">{t("remaining")}: {n(remaining)}</span>}
      </div>
      {error && <p className="notice error-text" role="alert">{t(error)}</p>}
    </div>
  );
}
