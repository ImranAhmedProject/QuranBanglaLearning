import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { generate, type Turn } from "@/lib/ai/gemini";
import { consumeQuota } from "@/lib/ai/quota";
import { getSurah, getVerse } from "@/lib/quran/server";

const schema = z.object({
  question: z.string().trim().min(2).max(1000),
  lang: z.enum(["bn", "en", "ar"]).default("bn"),
  s: z.number().int().min(1).max(114).optional(),
  a: z.number().int().min(1).max(286).optional(),
  history: z.array(z.object({ role: z.enum(["user", "model"]), text: z.string().max(6000) })).max(6).default([]),
});

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return fail("forbidden_origin", 403);
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return fail("invalid_request", 400);
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail("not_configured", 503);

  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? null;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const quota = await consumeQuota(token, ip).catch(() => null);
  if (!quota) return fail("unavailable", 503);
  if (!quota.ok) return fail("limit_reached", 429);

  const { question, lang, s, a, history } = input.data;
  const verse = s && a ? getVerse(s, a) : undefined;
  const language = { bn: "Bengali", en: "English", ar: "Arabic" }[lang];
  const system = [
    `You are the study assistant of the website Quran Bangla. Answer in ${language}, in under 300 words.`,
    "Never compose, reconstruct or invent Quran verses, translations, hadith or quotations from scholars.",
    "Quote an ayah only by copying it from the VERIFIED AYAH block, if one is given.",
    "If you mention a hadith, name the collection and tell the reader to verify its wording and grade; if unsure, leave it out.",
    "You are not a mufti. For rulings, personal matters or disputed questions, advise asking a qualified scholar. Say when you are unsure.",
    verse ? `VERIFIED AYAH (${getSurah(verse.s).name} ${verse.s}:${verse.a})\nArabic: ${verse.ar}\nBengali: ${verse.bn}\nEnglish: ${verse.en}` : "",
  ].join("\n");
  const turns: Turn[] = [...history, { role: "user", text: question }];
  const answer = await generate(system, turns, key);
  if (!answer) return fail("generation_failed", 502);
  return NextResponse.json({ answer, remaining: quota.remaining });
}
