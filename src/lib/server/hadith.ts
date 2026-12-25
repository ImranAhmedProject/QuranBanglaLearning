// Bengali hadith text is read from the public fawazahmed0/hadith-api dataset.
const BASE = process.env.HADITH_API_BASE ?? "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1";

export interface Hadith {
  hadithnumber: number;
  text: string;
  grades: { name: string; grade: string }[];
  reference: { book: number; hadith: number };
}

export interface HadithBook { id: string; edition: string; nameBn: string; nameEn: string; compilerBn: string; total: number }
export interface HadithSection { n: string; name: string; first: number; last: number }

export async function fetchSection(edition: string, section: string): Promise<Hadith[] | null> {
  try {
    const res = await fetch(`${BASE}/editions/${edition}/sections/${section}.json`, {
      next: { revalidate: 604800 }, signal: AbortSignal.timeout(12000),
    });
    return res.ok ? ((await res.json()).hadiths as Hadith[]) : null;
  } catch {
    return null;
  }
}

// Whole collections are large, so keep at most two in memory for searching.
const editions = new Map<string, Promise<Hadith[]>>();

export function fetchEdition(edition: string): Promise<Hadith[]> {
  let request = editions.get(edition);
  if (!request) {
    request = fetch(`${BASE}/editions/${edition}.min.json`, { cache: "no-store", signal: AbortSignal.timeout(25000) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`hadith ${res.status}`);
        return (await res.json()).hadiths as Hadith[];
      });
    request.catch(() => editions.delete(edition));
    editions.set(edition, request);
    if (editions.size > 2) editions.delete(editions.keys().next().value!);
  }
  return request;
}

export async function fetchHadith(edition: string, number: number): Promise<Hadith | null> {
  try {
    const res = await fetch(`${BASE}/editions/${edition}/${number}.json`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(8000) });
    return res.ok ? (((await res.json()).hadiths?.[0] as Hadith | undefined) ?? null) : null;
  } catch {
    return null;
  }
}
