"use client";
import { update } from "./store";
import { dateKey } from "./stats";

export const toggleBookmark = (key: string) =>
  update((l) => ({ bookmarks: { ...l.bookmarks, [key]: l.bookmarks[key] && !l.bookmarks[key].d ? { t: Date.now(), d: true } : { t: Date.now() } } }));

export const saveNote = (key: string, text: string) =>
  update((l) => ({ notes: { ...l.notes, [key]: text.trim() ? { t: Date.now(), text: text.trim() } : { t: Date.now(), text: "", d: true } } }));

export const setLastRead = (s: number, a: number) =>
  update((l) => ({
    lastRead: { s, a, t: Date.now() },
    history: { ...l.history, [s]: { a, t: Date.now() } },
    read: l.read[`${s}:${a}`] ? l.read : { ...l.read, [`${s}:${a}`]: 1 },
  }));

export const addActivity = (seconds: number) =>
  update((l) => ({ activity: { ...l.activity, [dateKey()]: (l.activity[dateKey()] ?? 0) + seconds } }));

export const addSearch = (term: string) =>
  update((l) => ({ searches: [term, ...l.searches.filter((s) => s !== term)].slice(0, 10) }));

export const markRead = (keys: string[]) =>
  update((l) => {
    const fresh = keys.filter((k) => !l.read[k]);
    return fresh.length ? { read: { ...l.read, ...Object.fromEntries(fresh.map((k) => [k, 1 as const])) } } : {};
  });
