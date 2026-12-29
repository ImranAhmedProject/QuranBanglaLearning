"use client";
// Imports bookmarks, notes and progress saved by the previous static site on the same domain.
import { update } from "./store";

const FLAG = "qb2:migrated";
const KEYS = ["qr_bookmarks", "qr_notes", "qr_activity", "qr_last_read"] as const;

async function fromIndexedDb(): Promise<Record<string, string>> {
  if (!indexedDB.databases || !(await indexedDB.databases()).some((d) => d.name === "quranBanglaDB")) return {};
  return new Promise((resolve) => {
    const open = indexedDB.open("quranBanglaDB");
    open.onerror = () => resolve({});
    open.onsuccess = () => {
      try {
        const request = open.result.transaction("kv").objectStore("kv").getAll();
        request.onerror = () => resolve({});
        request.onsuccess = () => resolve(Object.fromEntries(request.result.map((r) => [r.key, r.value])));
      } catch {
        resolve({});
      }
    };
  });
}

export async function migrateLegacy() {
  try {
    if (localStorage.getItem(FLAG)) return;
    const idb = await fromIndexedDb();
    const [bookmarks, notes, activity, lastRead] = KEYS.map((key) => {
      try {
        return JSON.parse(idb[key] ?? localStorage.getItem(key) ?? "null");
      } catch {
        return null;
      }
    });
    // A tiny timestamp means anything changed on the new site always wins.
    update((l) => ({
      bookmarks: { ...Object.fromEntries(Object.keys(bookmarks ?? {}).map((k) => [k, { t: 1 }])), ...l.bookmarks },
      notes: { ...Object.fromEntries(Object.entries(notes ?? {}).map(([k, text]) => [k, { t: 1, text: String(text) }])), ...l.notes },
      activity: { ...(activity ?? {}), ...l.activity },
      lastRead: l.lastRead ?? (lastRead?.surah ? { s: lastRead.surah, a: lastRead.ayah ?? 1, t: 1 } : null),
    }));
    localStorage.setItem(FLAG, "1");
  } catch {
    // Migration is best effort; never block the site.
  }
}
