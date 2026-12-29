"use client";
// One small external store, persisted to localStorage and (when signed in) synced to Firestore.
import { useSyncExternalStore } from "react";
import { emptyLibrary, hydrate, type Library, type Prefs } from "./model";

const KEY = "qb2:state";
const serverState = emptyLibrary();
const listeners = new Set<() => void>();
let state: Library | null = null;

export function getLibrary(): Library {
  if (state) return state;
  try {
    state = hydrate(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    state = emptyLibrary();
  }
  return state;
}

export function setLibrary(next: Library) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage can be full or blocked; the session still works from memory.
  }
  listeners.forEach((listener) => listener());
}

export function update(change: (library: Library) => Partial<Library>) {
  const current = getLibrary();
  setLibrary({ ...current, ...change(current) });
}

export const setPrefs = (prefs: Partial<Prefs>) =>
  update((l) => ({ prefs: { ...l.prefs, ...prefs }, prefsT: Date.now() }));

export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) { state = null; listener(); }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The selector must return a primitive or an object that only changes when its data does. */
export function useLibrary<T>(selector: (library: Library) => T): T {
  return useSyncExternalStore(subscribe, () => selector(getLibrary()), () => selector(serverState));
}
