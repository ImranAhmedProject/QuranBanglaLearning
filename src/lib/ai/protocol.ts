// Types and limits shared by the AI route and the chat UI. Keep this file free of server code.
export const MODES = ["auto", "simple", "detailed", "step"] as const;
export type Mode = (typeof MODES)[number];

export const LIMITS = {
  question: 1000,
  turnText: 6000,
  turns: 12,
  historyChars: 14_000,
  bodyBytes: 256_000,
} as const;

export interface Turn { role: "user" | "model"; text: string }

export type Source =
  | { kind: "quran"; s: number; a: number; slug: string; name: string; ar: string; text: string }
  | { kind: "tafsir"; s: number; a: number; source: string; book: string; lang: "bn" | "en" | "ar"; excerpt: string }
  | { kind: "hadith"; book: string; name: string; number: number; section: string | null; grade: string; excerpt: string };

export type Warning = "unverified_reference" | "unverified_arabic";
export type StatusStep = "quran" | "tafsir" | "hadith";

export type ErrorCode =
  | "forbidden_origin" | "invalid_request" | "not_configured" | "limit_reached" | "unavailable"
  | "too_fast" | "duplicate_request" | "rate_limited" | "timeout" | "blocked" | "generation_failed" | "interrupted";

export type StreamEvent =
  | { type: "meta"; remaining: number }
  | { type: "status"; step: StatusStep }
  | { type: "text"; delta: string }
  | { type: "done"; sources: Source[]; suggestions: string[]; warnings: Warning[]; truncated: boolean }
  | { type: "error"; code: ErrorCode };
