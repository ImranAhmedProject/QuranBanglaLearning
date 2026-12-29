export interface Entry { t: number; d?: boolean }
export interface Note extends Entry { text: string }
export interface Plan extends Entry { id: string; title: string; days: number; start: string; done: string[] }
export interface Place { lat: number; lon: number; label: string }

export interface Prefs {
  reciter: string; rate: number; repeat: number; autoNext: boolean;
  arabicSize: number; textSize: number; arabicFont: "uthmani" | "system";
  bn: boolean; en: boolean; tr: boolean; wbw: boolean; tajweed: boolean; hifz: boolean;
  extraLang: string;
  theme: "system" | "light" | "dark";
  accent: string;
  dailyGoalMin: number;
  prayerMethod: number;
  place: Place | null;
}

export interface Library {
  owner: string | null;
  bookmarks: Record<string, Entry>;
  notes: Record<string, Note>;
  history: Record<string, { a: number; t: number }>;
  lastRead: { s: number; a: number; t: number } | null;
  activity: Record<string, number>;
  read: Record<string, 1>;
  plans: Record<string, Plan>;
  taraweeh: { goal: number; days: Record<string, number> };
  searches: string[];
  prefs: Prefs;
  prefsT: number;
}

export const defaultPrefs: Prefs = {
  reciter: "ar.alafasy", rate: 1, repeat: 1, autoNext: true,
  arabicSize: 34, textSize: 17, arabicFont: "uthmani",
  bn: true, en: false, tr: false, wbw: false, tajweed: false, hifz: false,
  extraLang: "", theme: "system", accent: "", dailyGoalMin: 10, prayerMethod: 1, place: null,
};

export const emptyLibrary = (): Library => ({
  owner: null, bookmarks: {}, notes: {}, history: {}, lastRead: null, activity: {}, read: {}, plans: {},
  taraweeh: { goal: 20, days: {} }, searches: [], prefs: { ...defaultPrefs }, prefsT: 0,
});

/** Fill in missing fields so older or partial saved data can never crash the UI. */
export function hydrate(value: Partial<Library> | null | undefined): Library {
  const base = emptyLibrary();
  if (!value || typeof value !== "object") return base;
  return {
    ...base, ...value,
    taraweeh: { ...base.taraweeh, ...value.taraweeh, days: { ...value.taraweeh?.days } },
    prefs: { ...base.prefs, ...value.prefs },
  };
}

function newest<T extends { t: number }>(a: Record<string, T>, b: Record<string, T>) {
  const out: Record<string, T> = { ...a };
  for (const [key, value] of Object.entries(b)) if (!out[key] || value.t > out[key].t) out[key] = value;
  return out;
}

function highest(a: Record<string, number>, b: Record<string, number>) {
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = Math.max(out[key] ?? 0, value);
  return out;
}

/** Conflict-free merge of this browser and the account copy. Deletions survive as tombstones (d: true). */
export function mergeLibraries(local: Library, cloud: Library): Library {
  return {
    owner: cloud.owner ?? local.owner,
    bookmarks: newest(local.bookmarks, cloud.bookmarks),
    notes: newest(local.notes, cloud.notes),
    history: newest(local.history, cloud.history),
    lastRead: (cloud.lastRead?.t ?? 0) > (local.lastRead?.t ?? 0) ? cloud.lastRead : local.lastRead,
    activity: highest(local.activity, cloud.activity),
    read: { ...local.read, ...cloud.read },
    plans: newest(local.plans, cloud.plans),
    taraweeh: {
      goal: cloud.taraweeh.goal || local.taraweeh.goal,
      days: highest(local.taraweeh.days, cloud.taraweeh.days),
    },
    searches: [...new Set([...local.searches, ...cloud.searches])].slice(0, 10),
    prefs: cloud.prefsT > local.prefsT ? cloud.prefs : local.prefs,
    prefsT: Math.max(local.prefsT, cloud.prefsT),
  };
}

export const live = <T extends Entry>(records: Record<string, T>): [string, T][] =>
  Object.entries(records).filter(([, v]) => !v.d).sort((a, b) => b[1].t - a[1].t);
