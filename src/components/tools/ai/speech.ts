"use client";
// Voice features use only what the browser provides: speech recognition and speech synthesis.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { intlLocale, type Locale } from "@/lib/i18n/config";
import type { MessageKey } from "@/lib/i18n/messages";

export interface Segment { lang: Locale; text: string }

/** Short utterances (long ones stall in some browsers), with Arabic passages marked for an Arabic voice. */
export function speechSegments(answer: string, lang: Locale, size = 180): Segment[] {
  const clean = answer.replace(/\*\*/g, "").replace(/^\s*(?:[-*•]|#{1,6})\s+/gm, "").replace(/[﴿﴾]/g, " ");
  const runs = lang === "ar" ? [clean] : clean.split(/([\u0621-\u065f\u0670-\u06d3\u06d6-\u06ed][\u0621-\u065f\u0670-\u06ed\s]*)/);
  return runs.flatMap((run) => {
    const code: Locale = lang === "ar" || /^[\u0600-\u06ff\s]*[\u0621-\u064a][\u0600-\u06ff\s]*$/.test(run) ? "ar" : lang;
    return run.split(/(?<=[।.!?؟])\s+|\n+/).flatMap((sentence) => {
      const out: Segment[] = [];
      let rest = sentence.trim();
      while (rest.length > size) {
        const space = rest.lastIndexOf(" ", size);
        const cut = space > size / 2 ? space : size;
        out.push({ lang: code, text: rest.slice(0, cut) });
        rest = rest.slice(cut).trim();
      }
      if (/[\p{L}\p{N}]/u.test(rest)) out.push({ lang: code, text: rest });
      return out;
    });
  });
}

const noSubscribe = () => () => {};

interface Recognition {
  lang: string;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

const recognitionApi = () => (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;

const ERRORS: Record<string, MessageKey | null> = { "not-allowed": "aiMicDenied", "service-not-allowed": "aiMicDenied", "no-speech": "aiNoSpeech", aborted: null };

/** Speech to text. `onText` receives everything heard since listening began. */
export function useVoiceInput(lang: Locale, onText: (heard: string) => void) {
  const supported = useSyncExternalStore(noSubscribe, () => Boolean(recognitionApi()), () => false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const current = useRef<Recognition | null>(null);

  const stop = () => current.current?.stop();
  const cancel = () => {
    const recognition = current.current;
    current.current = null;
    recognition?.abort();
    setListening(false);
    setError(null);
  };
  const start = () => {
    const Api = recognitionApi();
    if (!Api) return;
    cancel();
    const recognition = new Api();
    recognition.lang = intlLocale(lang);
    recognition.interimResults = true;
    recognition.onresult = (e) => {
      if (current.current === recognition) onText(Array.from(e.results, (r) => r[0].transcript).join(" ").trim());
    };
    recognition.onerror = (e) => {
      if (current.current === recognition) setError(e.error in ERRORS ? ERRORS[e.error] : "aiVoiceFailed");
    };
    recognition.onend = () => {
      if (current.current !== recognition) return;
      current.current = null;
      setListening(false);
    };
    current.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      current.current = null;
      setError("aiVoiceFailed");
    }
  };

  useEffect(() => () => current.current?.abort(), []);
  return { supported, listening, error, start, stop, cancel };
}

/** Reads an answer aloud with the device's voices (not an AI voice). */
export function useSpeaker(lang: Locale) {
  const supported = useSyncExternalStore(noSubscribe, () => "speechSynthesis" in window, () => false);
  const [speakingId, setSpeaking] = useState<number | null>(null);
  const [noVoiceId, setNoVoice] = useState<number | null>(null);
  const run = useRef(0);

  const stop = () => {
    run.current += 1;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(null);
  };
  const speak = (id: number, answer: string) => {
    stop();
    const voices = window.speechSynthesis.getVoices();
    const voiceFor = (code: Locale) => voices.find((v) => v.lang.toLowerCase().replace("_", "-").startsWith(code));
    // Voice lists load late in some browsers; an empty list means "unknown", not "none".
    if (voices.length && !voiceFor(lang)) return setNoVoice(id);
    const segments = speechSegments(answer, lang).filter((s) => !voices.length || voiceFor(s.lang));
    if (!segments.length) return;
    setNoVoice(null);
    setSpeaking(id);
    const mine = run.current;
    const done = () => {
      if (run.current === mine) setSpeaking(null);
    };
    segments.forEach((segment, i) => {
      const utterance = new SpeechSynthesisUtterance(segment.text);
      utterance.lang = intlLocale(segment.lang);
      const voice = voiceFor(segment.lang);
      if (voice) utterance.voice = voice;
      if (i === segments.length - 1) utterance.onend = done;
      utterance.onerror = done;
      window.speechSynthesis.speak(utterance);
    });
  };

  useEffect(
    () => () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [],
  );
  return { supported, speakingId, noVoiceId, speak, stop };
}
