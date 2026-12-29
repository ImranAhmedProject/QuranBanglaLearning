"use client";
import { ArrowDown, BookOpenText, GitCompareArrows, History, Languages, Lightbulb, ListOrdered, MessageCircleQuestion, Plus, Search, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { LIMITS, MODES, type Mode } from "@/lib/ai/protocol";
import type { MessageKey } from "@/lib/i18n/messages";
import styles from "./AiChat.module.css";
import { Composer, type SurahOption } from "./ai/Composer";
import { Reply } from "./ai/Reply";
import { useSpeaker, useVoiceInput } from "./ai/speech";
import {
  activeChat, ask, claim, clearChat, deleteChat, getServerState, getState, newChat, retry, selectChat, setContext, setMode, stop, subscribe,
} from "./ai/store";

const MODE_LABEL: Record<Mode, MessageKey> = { auto: "aiModeAuto", simple: "aiModeSimple", detailed: "aiModeDetailed", step: "aiModeStep" };
const GENERAL: [MessageKey, typeof Search][] = [
  ["aiSugVerse", BookOpenText], ["aiSugTopic", Search], ["aiSugTafsir", GitCompareArrows], ["aiSugStep", ListOrdered],
  ["aiSugWord", Languages], ["aiSugConcept", Lightbulb],
];
const ABOUT_AYAH: [MessageKey, typeof Search][] = [
  ["aiCtxExplain", Lightbulb], ["aiCtxWords", Languages], ["aiCtxTafsir", GitCompareArrows], ["aiCtxRelated", Search],
];

export function AiChat({ surahs, configured }: { surahs: SurahOption[]; configured: boolean }) {
  const { t, lang } = useLocale();
  const { user, loading } = useAuth();
  const state = useSyncExternalStore(subscribe, getState, getServerState);
  const chat = activeChat(state);
  const [draft, setDraft] = useState("");
  const [atBottom, setAtBottom] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const follow = useRef(true);
  const spokenBefore = useRef("");
  const speaker = useSpeaker(lang);
  const voice = useVoiceInput(lang, (heard) => setDraft([spokenBefore.current, heard].filter(Boolean).join(" ").slice(0, LIMITS.question)));

  useEffect(() => {
    if (!loading) claim(user?.uid ?? null);
  }, [loading, user]);

  // The chat list closes when the reader taps elsewhere or presses Escape.
  useEffect(() => {
    const close = (e: Event) => {
      const list = menu.current;
      if (!list?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !list.contains(e.target as Node)) list.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  // Keep the newest words in view, unless the reader has scrolled up to read something else.
  useEffect(() => {
    const box = log.current;
    if (box && follow.current) box.scrollTop = chat.messages.length ? box.scrollHeight : 0;
  }, [chat.messages]);

  const getToken = async () => (user ? user.getIdToken() : null);
  const quiet = () => {
    voice.cancel();
    speaker.stop();
    follow.current = true;
    setAtBottom(true);
  };
  const send = (question: string) => {
    if (!configured || state.busy) return;
    quiet();
    void ask(question, lang, getToken);
  };
  const sendDraft = () => {
    const question = draft.trim();
    if (question.length < 2 || !configured || state.busy) return;
    setDraft("");
    send(question);
  };

  const jump = () => {
    follow.current = true;
    setAtBottom(true);
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  };
  const onScroll = () => {
    const box = log.current!;
    const near = box.scrollHeight - box.scrollTop - box.clientHeight < 64;
    follow.current = near;
    setAtBottom(near);
  };

  const clear = () => {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 4000);
      return;
    }
    speaker.stop();
    clearChat();
    setConfirming(false);
  };
  const titleOf = (messages: { text: string }[]) => messages[0]?.text.slice(0, 60) || t("aiUntitled");
  const lastReply = chat.messages.at(-1);
  const announcement = lastReply?.role !== "model" ? "" : lastReply.state === "streaming" ? t("thinking") : lastReply.state === "done" ? t("aiAnswerReady") : "";
  const suggestions = chat.context ? ABOUT_AYAH : GENERAL;

  return (
    <section className={styles.chat} aria-label={t("aiTafsir")}>
      <div className={styles.toolbar}>
        <fieldset className={styles.modes}>
          <legend className="sr-only">{t("aiModeLabel")}</legend>
          {MODES.map((mode) => (
            <label key={mode}>
              <input type="radio" name="ai-mode" className="sr-only" checked={state.mode === mode} onChange={() => setMode(mode)} />
              <span>{t(MODE_LABEL[mode])}</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.tools}>
          <button type="button" className="icon-btn" aria-label={t("aiNewChat")} title={t("aiNewChat")} onClick={() => { quiet(); newChat(); }}><Plus size={20} /></button>
          <details ref={menu} className={styles.history}>
            <summary className="icon-btn" aria-label={t("aiChats")} title={t("aiChats")}><History size={19} /></summary>
            <div>
              <p className="small muted">{t("aiChats")}</p>
              <ul className="plain">
                {state.chats.map((c) => (
                  <li key={c.id}>
                    <button type="button" aria-current={c.id === chat.id || undefined} onClick={() => { quiet(); selectChat(c.id); menu.current!.open = false; }}>
                      {titleOf(c.messages)}
                    </button>
                    {c.messages.length > 0 && (
                      <button type="button" className="icon-btn" aria-label={`${t("aiDeleteChat")}: ${titleOf(c.messages)}`} onClick={() => deleteChat(c.id)}><X size={16} /></button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="small muted">{t("aiPrivacy")}</p>
            </div>
          </details>
          <button
            type="button"
            className={`icon-btn ${confirming ? styles.confirm : ""}`}
            aria-label={t(confirming ? "aiClearConfirm" : "aiClearChat")}
            title={t(confirming ? "aiClearConfirm" : "aiClearChat")}
            onClick={clear}
            disabled={!chat.messages.length}
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>
      {confirming && <p className={styles.confirmNote} role="status">{t("aiClearConfirm")}</p>}
      {!configured && <p className="notice" role="alert">{t("aiNotConfigured")}</p>}

      <div className={styles.logWrap}>
        <div ref={log} className={styles.log} onScroll={onScroll} tabIndex={0} aria-label={t("aiTafsir")}>
          {chat.messages.length === 0 ? (
            <div className={styles.welcome}>
              <p className={styles.iqra} lang="ar" dir="rtl" aria-hidden="true">ٱقْرَأْ</p>
              <h2>{t("aiWelcome")}</h2>
              <p className="muted small">{t("aiWelcomeText")}</p>
              <div className={styles.suggestions}>
                {suggestions.map(([key, Icon]) => (
                  <button key={key} type="button" onClick={() => send(t(key))} disabled={!configured || state.busy}>
                    <Icon size={18} aria-hidden="true" /> <span>{t(key)}</span>
                  </button>
                ))}
              </div>
              <p className={styles.intro}><MessageCircleQuestion size={15} aria-hidden="true" /> {t("aiIntro")}</p>
            </div>
          ) : (
            chat.messages.map((message, i) =>
              message.role === "user" ? (
                <div key={message.id} className={styles.user}>
                  <span className="sr-only">{t("aiYou")}: </span>
                  <p dir="auto">{message.text}</p>
                </div>
              ) : (
                <Reply
                  key={message.id}
                  message={message}
                  isLast={i === chat.messages.length - 1}
                  busy={state.busy}
                  speaker={speaker}
                  onRetry={() => { quiet(); void retry(lang, getToken); }}
                  onAsk={send}
                />
              ),
            )
          )}
        </div>
        {!atBottom && chat.messages.length > 0 && (
          <button type="button" className={styles.jump} onClick={jump} aria-label={t("aiJumpLatest")} title={t("aiJumpLatest")}><ArrowDown size={18} /></button>
        )}
      </div>
      <p className="sr-only" role="status">{announcement}</p>

      <Composer
        draft={draft}
        onDraft={setDraft}
        onSend={sendDraft}
        onStop={stop}
        onListen={() => {
          speaker.stop();
          spokenBefore.current = draft.trim();
          voice.start();
        }}
        busy={state.busy}
        disabled={!configured}
        voice={voice}
        surahs={surahs}
        context={chat.context}
        onContext={setContext}
        remaining={state.remaining}
      />
    </section>
  );
}
