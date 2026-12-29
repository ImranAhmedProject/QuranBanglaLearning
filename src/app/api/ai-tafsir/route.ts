import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { answerQuestion, type AssistantEvent } from "@/lib/ai/assistant";
import { GeminiError, type Failure } from "@/lib/ai/gemini";
import { createLimiter } from "@/lib/ai/limiter";
import { LIMITS, type ErrorCode, type StreamEvent } from "@/lib/ai/protocol";
import { consumeQuota } from "@/lib/ai/quota";
import { requestSchema } from "@/lib/ai/schema";

export const maxDuration = 60;

const DEADLINE_MS = 55_000;
const PER_MINUTE = 10;
const burst = createLimiter(60_000);
const inFlight = new Set<string>();

/** Failures of the AI service itself: the question is not counted against the daily limit. */
const NOT_USERS_FAULT: Failure[] = ["rate_limited", "unavailable", "timeout", "generation_failed"];
const STATUS: Partial<Record<ErrorCode, number>> = { rate_limited: 503, unavailable: 503, timeout: 504, blocked: 422 };

const fail = (error: ErrorCode, status: number) => NextResponse.json({ error }, { status });
const hash = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 32);
const failureOf = (error: unknown): Failure => (error instanceof GeminiError ? error.code : "generation_failed");

function sameOrigin(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

async function readJson(request: NextRequest): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > LIMITS.bodyBytes) return null;
  try {
    const raw = await request.text();
    return raw.length > LIMITS.bodyBytes ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail("forbidden_origin", 403);
  const input = requestSchema.safeParse(await readJson(request));
  if (!input.success) return fail("invalid_request", 400);
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail("not_configured", 503);

  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? null;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const caller = hash(ip);
  if (!burst(caller, PER_MINUTE).ok) return fail("too_fast", 429);
  const fingerprint = hash(`${caller}|${JSON.stringify(input.data)}`);
  if (inFlight.has(fingerprint)) return fail("duplicate_request", 409);
  inFlight.add(fingerprint);

  const quota = await consumeQuota(token, ip).catch(() => null);
  if (!quota?.ok) {
    inFlight.delete(fingerprint);
    return quota ? fail("limit_reached", 429) : fail("unavailable", 503);
  }

  // Stop paying for tokens when the reader presses Stop, leaves, or the request runs too long.
  const abort = new AbortController();
  const deadline = setTimeout(() => abort.abort(new DOMException("deadline", "TimeoutError")), DEADLINE_MS);
  const gone = () => abort.abort();
  request.signal.addEventListener("abort", gone);
  if (request.signal.aborted) gone();
  const finish = () => {
    clearTimeout(deadline);
    request.signal.removeEventListener("abort", gone);
    inFlight.delete(fingerprint);
  };
  const refund = async (failure: Failure) => {
    if (NOT_USERS_FAULT.includes(failure)) await quota.refund?.().catch(() => {});
  };

  const events = answerQuestion(input.data, key, abort.signal);
  let first: IteratorResult<AssistantEvent>;
  try {
    first = await events.next(); // resolves once a model has accepted the question
  } catch (error) {
    finish();
    const failure = failureOf(error);
    await refund(failure);
    return failure === "aborted" ? new NextResponse(null, { status: 499 }) : fail(failure, STATUS[failure] ?? 502);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let answered = false;
      const send = (event: StreamEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // the reader has gone
        }
      };
      send({ type: "meta", remaining: quota.remaining });
      try {
        for (let next = first; !next.done; next = await events.next()) {
          if (next.value.type === "open") continue;
          answered ||= next.value.type === "text";
          send(next.value);
        }
      } catch (error) {
        const failure = failureOf(error);
        if (failure !== "aborted") {
          if (!answered) await refund(failure);
          send({ type: "error", code: failure });
        }
      } finally {
        finish();
        try {
          controller.close();
        } catch {
          // already cancelled
        }
      }
    },
    cancel() {
      abort.abort();
      finish();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
