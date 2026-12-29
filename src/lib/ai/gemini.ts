// Server-only client for the Gemini generateContent API (streaming, function calling, model fallback).
// generateContent is stateless: Google keeps no conversation object for us, unlike the newer Interactions API.
import type { Mode } from "./protocol";

export interface Part {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: { id?: string; name: string; args?: Record<string, unknown> };
  functionResponse?: { id?: string; name: string; response: Record<string, unknown> };
}
export interface Content { role: "user" | "model"; parts: Part[] }

export type Failure = "rate_limited" | "unavailable" | "timeout" | "blocked" | "generation_failed" | "interrupted" | "aborted";

export class GeminiError extends Error {
  constructor(public code: Failure) {
    super(code);
  }
}

export type ModelEvent =
  | { type: "open"; model: string }
  | { type: "text"; text: string }
  | { type: "tool"; name: string }
  | { type: "end"; truncated: boolean };

export interface StreamOptions {
  key: string;
  system: string;
  contents: Content[];
  mode: Mode;
  deep: boolean;
  signal: AbortSignal;
  declarations?: object[];
  runTool?: (name: string, args: unknown) => Promise<Record<string, unknown>>;
}

// Free-tier quotas are per model, so each fallback also adds free capacity.
const FAST = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"];
const DEEP = ["gemini-3.8-flash", "gemini-3.6-flash", ...FAST];
const MAX_TOOL_ROUNDS = 3;
const IDLE_MS = 25_000;

export function modelChain(deep: boolean): string[] {
  const { GEMINI_MODEL, GEMINI_DEEP_MODEL, GEMINI_FALLBACK_MODELS } = process.env;
  const primary = (deep && GEMINI_DEEP_MODEL) || GEMINI_MODEL;
  const custom = GEMINI_FALLBACK_MODELS?.split(",").map((m) => m.trim()).filter(Boolean);
  const rest = custom?.length ? custom : deep && !primary ? DEEP : FAST;
  return [...new Set([primary, ...rest].filter(Boolean) as string[])];
}

/** Gemini 3 and newer take a thinking level; 3.x no longer honours temperature, so none is sent. */
export function thinkingLevel(model: string, deep: boolean) {
  return /gemini-(3|4|flash)/.test(model) ? (deep ? "medium" : "low") : undefined;
}

const cooldown = new Map<string, number>();
export const resetCooldowns = () => cooldown.clear();

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Aborts when the caller does, or when the model sends nothing for a while. */
function watchdog(signal: AbortSignal) {
  const controller = new AbortController();
  const forward = () => controller.abort(signal.reason);
  if (signal.aborted) forward();
  else signal.addEventListener("abort", forward, { once: true });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const bump = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(new DOMException("idle", "TimeoutError")), IDLE_MS);
  };
  bump();
  return {
    signal: controller.signal,
    bump,
    close: () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", forward);
    },
  };
}

async function failureFor(model: string, res: Response): Promise<{ code: Failure; wait: number }> {
  const body = await res.text().catch(() => "");
  // Only the model and Google's status word are logged, never prompts or keys.
  console.warn(`[ai] ${model}: HTTP ${res.status} ${/"status"\s*:\s*"([A-Z_]+)"/.exec(body)?.[1] ?? ""}`.trim());
  if (res.status === 429) {
    const seconds = Number(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(body)?.[1] ?? 30);
    return { code: "rate_limited", wait: /PerDay/i.test(body) ? 3_600_000 : Math.min(seconds, 120) * 1000 };
  }
  if (res.status === 404) return { code: "unavailable", wait: 21_600_000 };
  if (res.status >= 500) return { code: "unavailable", wait: 15_000 };
  return { code: "generation_failed", wait: 0 };
}

async function open(model: string, contents: Content[], allowTools: boolean, o: StreamOptions) {
  let level = thinkingLevel(model, o.deep);
  let retried = false;
  for (;;) {
    const guard = watchdog(o.signal);
    let res: Response;
    try {
      const base = process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com";
      res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": o.key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: o.system }] },
          contents,
          ...(o.declarations ? { tools: [{ functionDeclarations: o.declarations }] } : {}),
          ...(o.declarations && !allowTools ? { toolConfig: { functionCallingConfig: { mode: "NONE" } } } : {}),
          generationConfig: { maxOutputTokens: o.deep ? 8192 : 4096, ...(level ? { thinkingConfig: { thinkingLevel: level } } : {}) },
        }),
        cache: "no-store",
        signal: guard.signal,
      });
    } catch (error) {
      guard.close();
      throw error;
    }
    if (res.ok && res.body) return { body: res.body, guard };
    guard.close();
    const failure = await failureFor(model, res);
    if (res.status === 400 && level) {
      level = undefined; // a model that rejects the thinking level still works without it
      continue;
    }
    if (res.status >= 500 && !retried && !o.signal.aborted) {
      retried = true;
      await pause(400);
      continue;
    }
    if (failure.wait) cooldown.set(model, Date.now() + failure.wait);
    throw new GeminiError(failure.code);
  }
}

interface Chunk {
  error?: { code?: number };
  promptFeedback?: { blockReason?: string };
  candidates?: { content?: { parts?: Part[] }; finishReason?: string }[];
}

async function* events(body: ReadableStream<Uint8Array>, bump: () => void): AsyncGenerator<Chunk> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      bump();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = done ? "" : blocks.pop()!;
      for (const block of blocks) {
        const data = block.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("\n");
        if (!data || data === "[DONE]") continue;
        try {
          yield JSON.parse(data) as Chunk;
        } catch {
          // ignore a malformed keep-alive line
        }
      }
      if (done) return;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

/**
 * Streams one answer. Models are tried in order until one starts answering; once text has been
 * shown there is no silent switch, so the reader never sees two answers glued together.
 */
export async function* streamGemini(o: StreamOptions): AsyncGenerator<ModelEvent> {
  const chain = modelChain(o.deep);
  const ready = chain.filter((m) => (cooldown.get(m) ?? 0) <= Date.now());
  let opened = false;
  let emitted = false;
  let last: Failure = "generation_failed";

  for (const model of ready.length ? ready : chain) {
    const contents = [...o.contents];
    try {
      for (let round = 0; ; round++) {
        const allowTools = Boolean(o.runTool) && round < MAX_TOOL_ROUNDS;
        const { body, guard } = await open(model, contents, allowTools, o);
        const parts: Part[] = [];
        let finish = "";
        try {
          if (!opened) {
            opened = true;
            yield { type: "open", model };
          }
          for await (const chunk of events(body, guard.bump)) {
            if (chunk.error) throw new GeminiError(chunk.error.code === 429 ? "rate_limited" : "unavailable");
            if (chunk.promptFeedback?.blockReason) throw new GeminiError("blocked");
            const candidate = chunk.candidates?.[0];
            for (const part of candidate?.content?.parts ?? []) {
              parts.push(part); // kept exactly as received: thought signatures must be returned
              if (part.text && !part.thought) {
                emitted = true;
                yield { type: "text", text: part.text };
              }
            }
            finish = candidate?.finishReason ?? finish;
          }
        } finally {
          guard.close();
        }
        if (["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"].includes(finish)) throw new GeminiError("blocked");

        const calls = parts.flatMap((p) => (p.functionCall ? [p.functionCall] : []));
        if (calls.length && allowTools) {
          for (const call of calls) yield { type: "tool", name: call.name };
          const responses = await Promise.all(calls.map(async (call): Promise<Part> => ({
            functionResponse: { ...(call.id ? { id: call.id } : {}), name: call.name, response: await o.runTool!(call.name, call.args ?? {}) },
          })));
          contents.push({ role: "model", parts }, { role: "user", parts: responses });
          if (emitted) yield { type: "text", text: "\n\n" }; // what follows the tool starts a new paragraph
          continue;
        }
        if (!emitted) throw new GeminiError("generation_failed");
        if (!finish) throw new GeminiError("interrupted");
        yield { type: "end", truncated: finish !== "STOP" };
        return;
      }
    } catch (error) {
      if (o.signal.aborted) throw new GeminiError((o.signal.reason as Error | undefined)?.name === "TimeoutError" ? "timeout" : "aborted");
      if (emitted) throw new GeminiError("interrupted");
      if (error instanceof GeminiError && error.code === "blocked") throw error;
      last = error instanceof GeminiError ? error.code : (error as Error).name === "TimeoutError" ? "timeout" : "unavailable";
    }
  }
  throw new GeminiError(last);
}
