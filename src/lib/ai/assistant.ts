// Server-only: one question in, a stream of UI events out.
import { getVerse } from "@/lib/quran/server";
import type { Locale } from "@/lib/i18n/config";
import { createFollowUpSplitter } from "./followups";
import { GeminiError, streamGemini, type Content } from "./gemini";
import { systemPrompt } from "./prompt";
import { LIMITS, type Source, type StreamEvent, type Turn } from "./protocol";
import { isComplex, retrieve } from "./retrieval";
import type { AiRequest } from "./schema";
import { verseSource } from "./sources";
import { toAsciiDigits } from "./text";
import { createToolRunner, declarations, toolStep } from "./tools";
import { checkAnswer, citedVerses } from "./verify";

/** Newest turns that fit the budget, alternating, starting with the user and ending with the model. */
export function normalizeHistory(history: Turn[]): Turn[] {
  const merged: Turn[] = [];
  for (const { role, text: raw } of history) {
    const text = raw.trim();
    if (!text) continue;
    const last = merged.at(-1);
    if (last?.role === role) last.text = `${last.text}\n\n${text}`;
    else merged.push({ role, text });
  }
  const kept: Turn[] = [];
  let budget: number = LIMITS.historyChars;
  for (let i = merged.length - 1; i >= 0; i--) {
    budget -= merged[i].text.length;
    if (budget < 0 && kept.length) break;
    kept.unshift(merged[i]);
  }
  while (kept[0]?.role === "model") kept.shift();
  while (kept.at(-1)?.role === "user") kept.pop();
  return kept;
}

type Quran = Extract<Source, { kind: "quran" }>;

/** Only sources the answer really rests on are shown under it. */
function selectSources(answer: string, collected: Source[], asked: string[], lang: Locale, s?: number, a?: number): Source[] {
  const verses = new Map<string, Source>();
  const selected = s && a ? getVerse(s, a) : undefined;
  if (selected) verses.set(`${selected.s}:${selected.a}`, verseSource(selected, lang));
  for (const v of citedVerses(answer)) verses.set(`${v.s}:${v.a}`, verseSource(v, lang));
  if (!verses.size) {
    for (const x of collected.filter((x): x is Quran => x.kind === "quran")) {
      if (asked.includes(`${x.s}:${x.a}`) && verses.size < 4) verses.set(`${x.s}:${x.a}`, x);
    }
  }
  // Verse references and list numbering are not hadith numbers.
  const numbers = new Set(toAsciiDigits(answer).replace(/\d{1,3}\s*[:：]\s*\d{1,3}|^\s*\d+[.)]/gm, " ").match(/\d+/g) ?? []);
  const others = new Map<string, Source>();
  for (const x of collected) {
    if (x.kind === "tafsir") others.set(`${x.source}:${x.s}:${x.a}`, x); // fetched only when the question needs it
    if (x.kind === "hadith" && numbers.has(String(x.number))) others.set(`${x.book}:${x.number}`, x);
  }
  return [...[...verses.values()].slice(0, 8), ...[...others.values()].slice(0, 5)];
}

export type AssistantEvent = StreamEvent | { type: "open" };

export async function* answerQuestion(input: AiRequest, key: string, signal: AbortSignal): AsyncGenerator<AssistantEvent> {
  const { question, lang, mode, s, a } = input;
  const history = normalizeHistory(input.history);
  const found = await retrieve({ question, lang, s, a, history });
  const collected = [...found.sources];
  const deep = mode === "detailed" || mode === "step" || (mode === "auto" && isComplex(question));
  const contents: Content[] = [...history, { role: "user" as const, text: question }].map((t) => ({ role: t.role, parts: [{ text: t.text }] }));

  const splitter = createFollowUpSplitter();
  let answer = "";
  let truncated = false;
  const stream = streamGemini({
    key, contents, mode, deep, signal, declarations,
    system: systemPrompt(lang, mode, found.blocks),
    runTool: createToolRunner(lang, (sources) => collected.push(...sources)),
  });
  for await (const event of stream) {
    if (event.type === "open") yield { type: "open" };
    else if (event.type === "tool") yield { type: "status", step: toolStep(event.name) };
    else if (event.type === "text") {
      const delta = splitter.push(event.text);
      if (delta) {
        answer += delta;
        yield { type: "text", delta };
      }
    } else truncated = event.truncated;
  }
  const { rest, suggestions } = splitter.finish();
  if (rest) {
    answer += rest;
    yield { type: "text", delta: rest };
  }
  if (!answer.trim()) throw new GeminiError("generation_failed");
  yield { type: "done", sources: selectSources(answer, collected, found.asked, lang, s, a), suggestions, warnings: checkAnswer(answer, lang), truncated };
}
