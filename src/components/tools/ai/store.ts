// The conversations of this browser tab. Held in memory only: a reload forgets them and nothing is
// written to disk. They survive moving to a verse and back, because the module stays loaded.
import { LIMITS, type ErrorCode, type Mode, type Source, type StatusStep, type StreamEvent, type Turn, type Warning } from "@/lib/ai/protocol";
import type { Locale } from "@/lib/i18n/config";

export type ReplyError = ErrorCode | "network";

export interface ChatMessage {
  id: number;
  role: "user" | "model";
  text: string;
  state?: "streaming" | "done" | "stopped" | "error";
  error?: ReplyError;
  step?: StatusStep;
  sources?: Source[];
  suggestions?: string[];
  warnings?: Warning[];
  truncated?: boolean;
}
export interface AyahContext { s: number; a: number }
export interface Chat { id: number; messages: ChatMessage[]; context: AyahContext | null }
export interface ChatState { chats: Chat[]; activeId: number; mode: Mode; remaining: number | null; busy: boolean }

const MAX_CHATS = 10;
const serverState: ChatState = { chats: [{ id: 0, messages: [], context: null }], activeId: 0, mode: "auto", remaining: null, busy: false };

let state = serverState;
let seq = 1;
let owner: string | null = null;
let active: { abort: AbortController; chatId: number; replyId: number } | null = null;
const listeners = new Set<() => void>();

const set = (next: Partial<ChatState>) => {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
};
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const getState = () => state;
export const getServerState = () => serverState;
export const activeChat = (s: ChatState) => s.chats.find((c) => c.id === s.activeId) ?? s.chats[0];

const emptyChat = (): Chat => ({ id: seq++, messages: [], context: null });
const patchChat = (id: number, change: (chat: Chat) => Chat) => set({ chats: state.chats.map((c) => (c.id === id ? change(c) : c)) });
const patchMessage = (chatId: number, messageId: number, change: Partial<ChatMessage>) =>
  patchChat(chatId, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === messageId ? { ...m, ...change } : m)) }));

/** Stops the answer being written and keeps what has arrived. */
export function stop() {
  if (!active) return;
  const { abort, chatId, replyId } = active;
  active = null;
  abort.abort();
  patchMessage(chatId, replyId, { state: "stopped", step: undefined });
  set({ busy: false });
}

export function newChat() {
  stop();
  if (!activeChat(state).messages.length) return;
  const chat = emptyChat();
  set({ chats: [chat, ...state.chats].slice(0, MAX_CHATS), activeId: chat.id });
}

export function selectChat(id: number) {
  if (id === state.activeId) return;
  stop();
  set({ activeId: id });
}

export function deleteChat(id: number) {
  if (id === state.activeId) stop();
  const left = state.chats.filter((c) => c.id !== id);
  const chats = left.length ? left : [emptyChat()];
  set({ chats, activeId: chats.some((c) => c.id === state.activeId) ? state.activeId : chats[0].id });
}

export function clearChat() {
  stop();
  patchChat(state.activeId, (c) => ({ ...c, messages: [] }));
}

export const setContext = (context: AyahContext | null) => patchChat(state.activeId, (c) => ({ ...c, context }));
export const setMode = (mode: Mode) => set({ mode });

/** Forgets everything when the signed-in account leaves or changes, so the next person sees nothing. */
export function claim(uid: string | null) {
  if (owner && owner !== uid) {
    stop();
    const chat = emptyChat();
    set({ chats: [chat], activeId: chat.id, remaining: null });
  }
  owner = uid;
}

/** Answered turns only, newest first within the budget the server accepts. */
export function historyOf(messages: ChatMessage[]): Turn[] {
  const pairs: [Turn, Turn][] = [];
  for (let i = 1; i < messages.length; i++) {
    const [asked, reply] = [messages[i - 1], messages[i]];
    if (asked.role === "user" && reply.role === "model" && reply.text.trim() && reply.state !== "error") {
      pairs.push([{ role: "user", text: asked.text }, { role: "model", text: reply.text.slice(0, LIMITS.turnText) }]);
    }
  }
  const kept: Turn[] = [];
  let budget: number = LIMITS.historyChars;
  for (const pair of pairs.reverse()) {
    budget -= pair[0].text.length + pair[1].text.length;
    if (kept.length + 2 > LIMITS.turns || (budget < 0 && kept.length)) break;
    kept.unshift(...pair);
  }
  return kept;
}

async function readEvents(body: ReadableStream<Uint8Array>, onEvent: (event: StreamEvent) => void) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = done ? "" : lines.pop()!;
    for (const line of lines) {
      if (!line.trim()) continue;
      let event: StreamEvent;
      try {
        event = JSON.parse(line) as StreamEvent;
      } catch {
        continue;
      }
      onEvent(event);
    }
    if (done) return;
  }
}

/** Sends a question and streams the reply into the active chat. Only one answer is written at a time. */
export async function ask(question: string, lang: Locale, getToken: () => Promise<string | null>): Promise<boolean> {
  const text = question.trim();
  if (state.busy || text.length < 2) return false;
  const chat = activeChat(state);
  const history = historyOf(chat.messages);
  const asked: ChatMessage = { id: seq++, role: "user", text };
  const reply: ChatMessage = { id: seq++, role: "model", text: "", state: "streaming" };
  const mine = { abort: new AbortController(), chatId: chat.id, replyId: reply.id };
  active = mine;
  set({ busy: true });
  patchChat(chat.id, (c) => ({ ...c, messages: [...c.messages, asked, reply] }));

  const update = (change: Partial<ChatMessage>) => {
    if (active === mine) patchMessage(chat.id, reply.id, change); // a stopped answer must not change again
  };
  let answer = "";
  let finished = false;
  try {
    const token = await getToken().catch(() => null);
    if (active !== mine) return true;
    const res = await fetch("/api/ai-tafsir", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ question: text, lang, mode: state.mode, history, ...(chat.context ?? {}) }),
      signal: mine.abort.signal,
    });
    if (!res.ok || !res.body) {
      const data = (await res.json().catch(() => ({}))) as { error?: ErrorCode };
      if (data.error === "limit_reached") set({ remaining: 0 });
      update({ state: "error", error: data.error ?? "generation_failed" });
      return true;
    }
    await readEvents(res.body, (event) => {
      if (active !== mine) return;
      if (event.type === "meta") set({ remaining: event.remaining });
      else if (event.type === "status") update({ step: event.step });
      else if (event.type === "text") update({ text: (answer += event.delta), step: undefined });
      else if (event.type === "done") {
        finished = true;
        const { sources, suggestions, warnings, truncated } = event;
        update({ state: "done", step: undefined, sources, suggestions, warnings, truncated });
      } else {
        finished = true;
        update({ state: "error", step: undefined, error: event.code });
      }
    });
    if (!finished) update({ state: "error", step: undefined, error: "interrupted" });
  } catch {
    update({ state: "error", step: undefined, error: "network" });
  } finally {
    if (active === mine) {
      active = null;
      set({ busy: false });
    }
  }
  return true;
}

/** Replaces the last exchange with a fresh answer to the same question. */
export function retry(lang: Locale, getToken: () => Promise<string | null>) {
  if (state.busy) return;
  const chat = activeChat(state);
  const [asked, reply] = chat.messages.slice(-2);
  if (asked?.role !== "user" || reply?.role !== "model") return;
  patchChat(chat.id, (c) => ({ ...c, messages: c.messages.slice(0, -2) }));
  return ask(asked.text, lang, getToken);
}
