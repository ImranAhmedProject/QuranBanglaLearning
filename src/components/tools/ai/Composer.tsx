import { ArrowUp, Mic, Square, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { LIMITS } from "@/lib/ai/protocol";
import styles from "../AiChat.module.css";
import type { useVoiceInput } from "./speech";
import type { AyahContext } from "./store";

export interface SurahOption { n: number; bn: string; name: string; ar: string; count: number }

function AyahPreview({ s, a }: AyahContext) {
  const { lang } = useLocale();
  const [verse, setVerse] = useState<{ ar: string; bn: string; en: string } | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/verses?keys=${s}:${a}`, { signal: abort.signal })
      .then((res) => (res.ok ? res.json() : []))
      .then(([first]) => setVerse(first ?? null))
      .catch(() => {});
    return () => abort.abort();
  }, [s, a]);
  if (!verse) return null;
  return (
    <div className={styles.preview}>
      <p lang="ar" dir="rtl" className={styles.arabicBlock}>{verse.ar}</p>
      {lang !== "ar" && <p>{lang === "bn" ? verse.bn : verse.en}</p>}
    </div>
  );
}

interface Props {
  draft: string;
  onDraft: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  onListen: () => void;
  busy: boolean;
  disabled: boolean;
  voice: ReturnType<typeof useVoiceInput>;
  surahs: SurahOption[];
  context: AyahContext | null;
  onContext: (context: AyahContext | null) => void;
  remaining: number | null;
}

export function Composer({ draft, onDraft, onSend, onStop, onListen, busy, disabled, voice, surahs, context, onContext, remaining }: Props) {
  const { t, lang, n } = useLocale();
  const input = useRef<HTMLTextAreaElement>(null);
  const surah = context && surahs[context.s - 1];
  const canSend = !busy && !disabled && draft.trim().length >= 2;

  useEffect(() => {
    const box = input.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, 144)}px`;
  }, [draft]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape" && busy) return onStop();
    // Phone keyboards use Enter for a new line; Bengali and Arabic input methods use it while composing.
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || window.matchMedia("(pointer: coarse)").matches) return;
    e.preventDefault();
    if (canSend) onSend();
  };

  return (
    <form
      className={styles.composer}
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSend();
      }}
    >
      <div className={styles.context}>
        <select aria-label={t("aiContext")} value={context?.s ?? 0} onChange={(e) => onContext(Number(e.target.value) ? { s: Number(e.target.value), a: 1 } : null)}>
          <option value={0}>{t("aiContext")}: {t("none")}</option>
          {surahs.map((s) => <option key={s.n} value={s.n}>{n(s.n)}. {lang === "bn" ? s.bn : lang === "ar" ? s.ar : s.name}</option>)}
        </select>
        {context && surah && (
          <>
            <select className={styles.ayah} aria-label={t("ayah")} value={context.a} onChange={(e) => onContext({ s: context.s, a: Number(e.target.value) })}>
              {Array.from({ length: surah.count }, (_, i) => <option key={i} value={i + 1}>{t("ayah")} {n(i + 1)}</option>)}
            </select>
            <button type="button" className="icon-btn" aria-label={t("aiRemoveContext")} title={t("aiRemoveContext")} onClick={() => onContext(null)}><X size={18} /></button>
          </>
        )}
      </div>
      {context && (
        <details className={styles.previewToggle}>
          <summary>{t("aiContextShow")}</summary>
          <AyahPreview key={`${context.s}:${context.a}`} {...context} />
        </details>
      )}

      {voice.listening && <p className={styles.listening} role="status">{t("aiListening")}</p>}
      {voice.error && <p className="small error-text" role="alert">{t(voice.error)}</p>}

      <div className={styles.box}>
        <textarea
          ref={input}
          rows={1}
          value={draft}
          maxLength={LIMITS.question}
          placeholder={t("aiPlaceholder")}
          aria-label={t("aiPlaceholder")}
          disabled={disabled}
          onChange={(e) => onDraft(e.target.value)}
          onKeyDown={onKeyDown}
        />
        {voice.supported && (
          <button
            type="button"
            className={styles.mic}
            aria-pressed={voice.listening}
            aria-label={t(voice.listening ? "aiStopListening" : "voiceInput")}
            title={t(voice.listening ? "aiStopListening" : "voiceInput")}
            onClick={voice.listening ? voice.stop : onListen}
            disabled={disabled}
          >
            <Mic size={20} />
          </button>
        )}
        {busy ? (
          <button type="button" className={styles.send} aria-label={t("aiStop")} title={t("aiStop")} onClick={onStop}><Square size={16} fill="currentColor" /></button>
        ) : (
          <button type="submit" className={styles.send} aria-label={t("ask")} title={t("ask")} disabled={!canSend}><ArrowUp size={20} /></button>
        )}
      </div>

      <div className={styles.meta}>
        <span>{t("aiDisclaimer")}</span>
        {draft.length > LIMITS.question - 200 && <span>{n(draft.length)}/{n(LIMITS.question)}</span>}
        {remaining !== null && <span>{t("remaining")}: {n(remaining)}</span>}
      </div>
    </form>
  );
}
