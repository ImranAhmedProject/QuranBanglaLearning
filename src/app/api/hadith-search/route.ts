import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import books from "@data/content/hadith-books.json";
import { fetchEdition } from "@/lib/server/hadith";

const schema = z.object({ book: z.enum(["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"]), q: z.string().trim().min(2).max(100) });

export async function GET(request: NextRequest) {
  const input = schema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!input.success) return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  const book = books.books.find((b) => b.id === input.data.book)!;
  const needle = input.data.q.normalize("NFC").toLowerCase();
  try {
    const found = (await fetchEdition(book.edition)).filter((h) => h.text.normalize("NFC").toLowerCase().includes(needle));
    return NextResponse.json({
      total: found.length,
      results: found.slice(0, 30).map((h) => ({ number: h.hadithnumber, section: h.reference.book, text: h.text.slice(0, 400) })),
    });
  } catch {
    return NextResponse.json({ error: "source_unavailable" }, { status: 502 });
  }
}
