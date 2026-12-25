// Published tafsir books served by spa5k/tafsir_api. Text is shown as published, never generated.
const BASE = process.env.TAFSIR_API_BASE ?? "https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main";

export const TAFSIR_SOURCES = [
  { id: "bn-tafseer-ibn-e-kaseer", lang: "bn", name: "তাফসীর ইবনে কাসীর" },
  { id: "bn-tafsir-abu-bakr-zakaria", lang: "bn", name: "তাফসীর আবু বকর যাকারিয়া" },
  { id: "bn-tafsir-ahsanul-bayaan", lang: "bn", name: "তাফসীর আহসানুল বায়ান" },
  { id: "en-tafisr-ibn-kathir", lang: "en", name: "Tafsir Ibn Kathir" },
  { id: "en-tafsir-maarif-ul-quran", lang: "en", name: "Ma'arif al-Qur'an" },
  { id: "ar-tafsir-muyassar", lang: "ar", name: "التفسير الميسر" },
  { id: "ar-tafsir-al-tabari", lang: "ar", name: "تفسير الطبري" },
] as const;

/** Returns the text, "" when the book has no entry for this ayah, or null when the source is unreachable. */
export async function fetchTafsir(source: string, surah: number, ayah: number): Promise<string | null> {
  try {
    const res = await fetch(`${BASE}/tafsir/${source}/${surah}/${ayah}.json`, {
      next: { revalidate: 604800 }, signal: AbortSignal.timeout(12000),
    });
    if (res.status === 404) return "";
    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    return (data.text ?? "").replace(/<[^>]+>/g, " ").replace(/[ \t]+/g, " ").trim();
  } catch {
    return null;
  }
}
