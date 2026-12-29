import { BookOpenText, Check, ChevronDown, Copy, RotateCcw, ShieldCheck, Square, TriangleAlert, Volume2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { Source, StatusStep, Warning } from "@/lib/ai/protocol";
import type { MessageKey } from "@/lib/i18n/messages";
import styles from "../AiChat.module.css";
import { Answer } from "./Answer";
import type { useSpeaker } from "./speech";
import type { ChatMessage, ReplyError } from "./store";

const ERRORS: Record<ReplyError, MessageKey> = {
  network: "aiErrNetwork", rate_limited: "aiErrBusy", unavailable: "aiErrBusy", timeout: "aiErrTimeout",
  blocked: "aiErrBlocked", interrupted: "aiErrInterrupted", too_fast: "aiErrTooFast", duplicate_request: "aiErrDuplicate",
  invalid_request: "aiErrInvalid", limit_reached: "aiLimit", not_configured: "aiNotConfigured",
  generation_failed: "aiFailed", forbidden_origin: "aiFailed",
};
const NO_RETRY: ReplyError[] = ["limit_reached", "not_configured"];
const STEPS: Record<StatusStep, MessageKey> = { quran: "aiStepQuran", tafsir: "aiStepTafsir", hadith: "aiStepHadith" };
const WARNINGS: Record<Warning, MessageKey> = { unverified_reference: "aiWarnReference", unverified_arabic: "aiWarnArabic" };

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const done = document.execCommand("copy");
    area.remove();
    return done;
  }
}

interface Props {
  message: ChatMessage;
  isLast: boolean;
  busy: boolean;
  speaker: ReturnType<typeof useSpeaker>;
  onRetry: () => void;
  onAsk: (question: string) => void;
}

export function Reply({ message, isLast, busy, speaker, onRetry, onAsk }: Props) {
  const { t, n, lang, href } = useLocale();
  const [copied, setCopied] = useState(false);
  const { state, text, sources = [], error } = message;
  const streaming = state === "streaming";
  const speaking = speaker.speakingId === message.id;

  const sourceInfo = (source: Source) => {
    if (source.kind === "quran") {
      return { kind: t("quran"), label: `${source.name} ${n(source.s)}:${n(source.a)}`, url: href(`/surah/${source.slug}#ayah-${source.a}`) };
    }
    if (source.kind === "tafsir") {
      return { kind: t("tafsir"), label: `${source.book} · ${n(source.s)}:${n(source.a)}`, url: href(`/tafsir/${source.s}/${source.a}?source=${source.source}`) };
    }
    const path = source.section ? `/hadith/${source.book}/${source.section}#h-${source.number}` : `/hadith/${source.book}`;
    return { kind: t("hadith"), label: `${source.name} ${n(source.number)}`, url: href(path) };
  };
  const links = new Map(sources.flatMap((s) => (s.kind === "quran" ? [[`${s.s}:${s.a}`, sourceInfo(s).url] as const] : [])));

  const copy = async () => {
    const cited = sources.map((s) => sourceInfo(s).label).join("; ");
    const full = [text.replace(/\*\*/g, "").trim(), cited && `${t("aiSources")}: ${cited}`].filter(Boolean).join("\n\n");
    if (!(await copyText(full))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article className={styles.reply} data-state={state} aria-label={t("aiAssistant")} aria-busy={streaming}>
      {text && <Answer text={text} links={links} arabicInterface={lang === "ar"} />}
      {streaming && (!text || message.step) && (
        <p className={styles.thinking}>
          <span className={styles.dots} aria-hidden="true"><i /><i /><i /></span>
          {t(message.step ? STEPS[message.step] : "thinking")}
        </p>
      )}
      {state === "stopped" && <p className="small muted">{t("aiStopped")}</p>}
      {state === "error" && error && (
        <div className={styles.failure} role="alert">
          <TriangleAlert size={18} aria-hidden="true" />
          <span>{t(ERRORS[error] ?? "aiFailed")}</span>
          {isLast && !NO_RETRY.includes(error) && (
            <button type="button" className={styles.retry} onClick={onRetry} disabled={busy}><RotateCcw size={15} aria-hidden="true" /> {t("retry")}</button>
          )}
        </div>
      )}
      {message.warnings?.map((w) => (
        <p key={w} className={styles.warning} role="note"><TriangleAlert size={18} aria-hidden="true" /> {t(WARNINGS[w])}</p>
      ))}
      {message.truncated && (
        <p className={styles.warning} role="note">
          <span>{t("aiTruncated")}</span>
          {isLast && <button type="button" className={styles.retry} onClick={() => onAsk(t("aiContinuePrompt"))} disabled={busy}>{t("aiContinue")}</button>}
        </p>
      )}

      {sources.length > 0 && (
        <section className={styles.sources} aria-label={t("aiSources")}>
          <p className={styles.sourcesTitle}><ShieldCheck size={16} aria-hidden="true" /> {t("aiSources")}</p>
          {sources.map((source) => {
            const info = sourceInfo(source);
            return (
              <details key={`${source.kind}-${info.label}`} className={styles.source}>
                <summary><span>{info.label}</span><small>{info.kind}</small><ChevronDown size={16} aria-hidden="true" /></summary>
                <div>
                  {source.kind === "quran" ? (
                    <>
                      <p lang="ar" dir="rtl" className={styles.arabicBlock}>{source.ar}</p>
                      {source.text && <p>{source.text}</p>}
                    </>
                  ) : (
                    <>
                      {source.kind === "hadith" && source.grade && <p className="small muted">{source.grade}</p>}
                      <p className={styles.excerpt} dir="auto" lang={source.kind === "tafsir" ? source.lang : "bn"}>{source.excerpt}</p>
                    </>
                  )}
                  <Link href={info.url} className={styles.open}><BookOpenText size={15} aria-hidden="true" /> {t("aiOpenSource")}</Link>
                </div>
              </details>
            );
          })}
        </section>
      )}

      {!streaming && text && (
        <div className={styles.actions}>
          <button type="button" onClick={copy}>{copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />} {t(copied ? "copied" : "copy")}</button>
          {speaker.supported && (
            <button type="button" aria-pressed={speaking} onClick={() => (speaking ? speaker.stop() : speaker.speak(message.id, text))}>
              {speaking ? <Square size={15} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />} {t(speaking ? "aiStopSpeak" : "speak")}
            </button>
          )}
          {isLast && state !== "error" && (
            <button type="button" onClick={onRetry} disabled={busy}><RotateCcw size={15} aria-hidden="true" /> {t("aiRegenerate")}</button>
          )}
        </div>
      )}
      {speaker.noVoiceId === message.id && <p className="small error-text" role="alert">{t("aiNoVoice")}</p>}

      {isLast && state === "done" && !!message.suggestions?.length && (
        <div className={styles.followups}>
          <p>{t("aiFollowups")}</p>
          {message.suggestions.map((question) => (
            <button key={question} type="button" onClick={() => onAsk(question)} disabled={busy}>{question}</button>
          ))}
        </div>
      )}
    </article>
  );
}
