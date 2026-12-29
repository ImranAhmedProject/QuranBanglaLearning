// Server-only: the registered tools the model may call. Arguments are validated; nothing else is reachable.
import { z } from "zod";
import { getVerse } from "@/lib/quran/server";
import type { Locale } from "@/lib/i18n/config";
import type { Source, StatusStep } from "./protocol";
import { searchVerses } from "./retrieval";
import { HADITH_IDS, hadithByNumber, searchHadithBook, TAFSIR_IDS, tafsirSource, verseSource } from "./sources";

const MAX_CALLS = 6;
const TIMEOUT_MS = 20_000;

const whole = (min: number, max: number) => z.coerce.number().int().min(min).max(max);
const schemas = {
  get_ayahs: z.object({ surah: whole(1, 114), from: whole(1, 286), to: whole(1, 286).optional() }),
  search_quran: z.object({ query: z.string().trim().min(2).max(120), surah: whole(1, 114).optional() }),
  get_tafsir: z.object({ surah: whole(1, 114), ayah: whole(1, 286), source: z.enum(TAFSIR_IDS) }),
  search_hadith: z.object({ query: z.string().trim().min(2).max(120), book: z.enum(HADITH_IDS).default("bukhari") }),
  get_hadith: z.object({ book: z.enum(HADITH_IDS), number: whole(1, 10_000) }),
};
type Name = keyof typeof schemas;

const int = (description: string) => ({ type: "integer", description });
const text = (description: string) => ({ type: "string", description });
const oneOf = (values: readonly string[], description: string) => ({ type: "string", enum: [...values], description });
const declare = (name: Name, description: string, properties: object, required: string[]) =>
  ({ name, description, parameters: { type: "object", properties, required } });

export const declarations = [
  declare("get_ayahs", "Verified Arabic text and translation of Quran verses by number.",
    { surah: int("Surah number 1-114"), from: int("First ayah"), to: int("Last ayah, at most 9 after the first") }, ["surah", "from"]),
  declare("search_quran", "Find Quran verses about a topic. Use short keywords in Bengali, English or Arabic.",
    { query: text("Keywords, e.g. patience"), surah: int("Optional surah to search in") }, ["query"]),
  declare("get_tafsir", "Read what a published tafsir book says about one ayah.",
    { surah: int("Surah number"), ayah: int("Ayah number"), source: oneOf(TAFSIR_IDS, "Tafsir book; the prefix is its language") }, ["surah", "ayah", "source"]),
  declare("search_hadith", "Search one hadith collection. The dataset is in Bengali, so the query must be Bengali keywords.",
    { query: text("Bengali keywords"), book: oneOf(HADITH_IDS, "Collection, bukhari by default") }, ["query"]),
  declare("get_hadith", "Get a hadith by its number in a collection.",
    { book: oneOf(HADITH_IDS, "Collection"), number: int("Hadith number") }, ["book", "number"]),
];

export const toolStep = (name: string): StatusStep => (name.includes("hadith") ? "hadith" : name.includes("tafsir") ? "tafsir" : "quran");

export function createToolRunner(lang: Locale, collect: (sources: Source[]) => void) {
  let calls = 0;
  const verses = (list: NonNullable<ReturnType<typeof getVerse>>[]) => {
    collect(list.map((v) => verseSource(v, lang)));
    return { verses: list.map((v) => ({ ref: `${v.s}:${v.a}`, arabic: v.ar, translation: lang === "bn" ? v.bn : lang === "en" ? v.en : "" })) };
  };
  const hadith = (list: Source[]) => {
    collect(list);
    return list.length
      ? { note: "Bengali text from the dataset. Say so if you translate it.", results: list.flatMap((h) => (h.kind === "hadith" ? [{ collection: h.name, number: h.number, grade: h.grade || "not given", text: h.excerpt }] : [])) }
      : { results: [], note: "No matching hadith found. Do not cite one from memory." };
  };

  async function run(name: Name, raw: unknown): Promise<Record<string, unknown>> {
    const parsed = schemas[name].safeParse(raw);
    if (!parsed.success) return { error: "invalid_arguments", detail: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ").slice(0, 300) };
    switch (name) {
      case "get_ayahs": {
        const { surah, from, to } = parsed.data as z.infer<typeof schemas.get_ayahs>;
        const list = [];
        for (let a = from; a <= Math.min(to ?? from, from + 9); a++) {
          const v = getVerse(surah, a);
          if (v) list.push(v);
        }
        return list.length ? verses(list) : { error: "no_such_ayah" };
      }
      case "search_quran": {
        const { query, surah } = parsed.data as z.infer<typeof schemas.search_quran>;
        const list = searchVerses(query, { surah, limit: 6 });
        return list.length ? verses(list) : { verses: [], note: "No match. Try other keywords or say you could not find it." };
      }
      case "get_tafsir": {
        const { surah, ayah, source } = parsed.data as z.infer<typeof schemas.get_tafsir>;
        const found = await tafsirSource(source, surah, ayah);
        if (found?.kind !== "tafsir") return { error: "no_entry_or_source_unavailable" };
        collect([found]);
        return { book: found.book, ref: `${surah}:${ayah}`, text: found.excerpt };
      }
      case "search_hadith": {
        const { query, book } = parsed.data as z.infer<typeof schemas.search_hadith>;
        return hadith(await searchHadithBook(book, query, lang));
      }
      case "get_hadith": {
        const { book, number } = parsed.data as z.infer<typeof schemas.get_hadith>;
        const found = await hadithByNumber(book, number, lang);
        return hadith(found ? [found] : []);
      }
    }
  }

  return async (name: string, args: unknown): Promise<Record<string, unknown>> => {
    if (!Object.hasOwn(schemas, name)) return { error: "unknown_tool" };
    if (++calls > MAX_CALLS) return { error: "tool_call_limit_reached" };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<Record<string, unknown>>((resolve) => {
      timer = setTimeout(() => resolve({ error: "source_timeout" }), TIMEOUT_MS);
    });
    try {
      return await Promise.race([run(name as Name, args), late]);
    } catch {
      return { error: "source_unavailable" };
    } finally {
      clearTimeout(timer);
    }
  };
}
