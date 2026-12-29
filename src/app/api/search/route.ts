import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { searchQuran } from "@/lib/quran/search";
import { getAllVerses, getSurahs } from "@/lib/quran/server";

const schema = z.object({
  q: z.string().trim().min(1).max(100),
  scope: z.enum(["all", "arabic", "bengali", "english"]).default("all"),
  surah: z.coerce.number().int().min(0).max(114).default(0),
  offset: z.coerce.number().int().min(0).max(7000).default(0),
});

export function GET(request: NextRequest) {
  const input = schema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!input.success) return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  const { q, ...options } = input.data;
  return NextResponse.json(searchQuran(q, getAllVerses(), getSurahs(), options), {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
