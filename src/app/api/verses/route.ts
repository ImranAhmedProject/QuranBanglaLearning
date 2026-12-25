import { NextResponse, type NextRequest } from "next/server";
import { getVerse } from "@/lib/quran/server";

/** /api/verses?keys=1:1,2:255 - text for bookmarks, notes and history. */
export function GET(request: NextRequest) {
  const keys = (request.nextUrl.searchParams.get("keys") ?? "").split(",").filter((k) => /^\d{1,3}:\d{1,3}$/.test(k));
  if (!keys.length || keys.length > 200) return NextResponse.json({ error: "invalid_keys" }, { status: 400 });
  const verses = keys.flatMap((key) => {
    const [s, a] = key.split(":").map(Number);
    const v = getVerse(s, a);
    return v ? [{ s: v.s, a: v.a, g: v.g, ar: v.ar, bn: v.bn, en: v.en }] : [];
  });
  return NextResponse.json(verses, { headers: { "Cache-Control": "public, max-age=86400" } });
}
