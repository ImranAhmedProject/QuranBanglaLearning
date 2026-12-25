"use client";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./client";
import { emptyLibrary, hydrate, mergeLibraries } from "@/lib/library/model";
import { bestStreak } from "@/lib/library/stats";
import { getLibrary, setLibrary, subscribe } from "@/lib/library/store";

/** Merges the account copy into this browser, then saves later changes. Returns a stop function. */
export async function startSync(uid: string, onError: () => void) {
  const ref = doc(db(), "users", uid);
  const snapshot = await getDoc(ref);
  const data = snapshot.data() ?? {};
  // `progress` is the field the previous site wrote, so streaks and taraweeh carry over.
  const cloud = hydrate({
    ...data.library,
    owner: uid,
    activity: { ...data.progress?.activity, ...data.library?.activity },
    taraweeh: data.library?.taraweeh ?? data.progress?.taraweeh,
  });
  const local = getLibrary();
  // Never mix two people's data on a shared computer.
  const base = local.owner && local.owner !== uid ? { ...emptyLibrary(), prefs: local.prefs } : local;
  setLibrary({ ...mergeLibraries(base, cloud), owner: uid });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const push = () => {
    timer = undefined;
    const library = getLibrary();
    if (library.owner !== uid) return;
    const progress = { activity: library.activity, taraweeh: library.taraweeh, bestStreak: bestStreak(library.activity) };
    setDoc(ref, { library: JSON.parse(JSON.stringify(library)), progress, updatedAt: serverTimestamp() }, {
      mergeFields: ["library", "progress.activity", "progress.taraweeh", "progress.bestStreak", "updatedAt"],
    }).catch(onError);
  };
  const unsubscribe = subscribe(() => { timer ??= setTimeout(push, 4000); });
  const flush = () => { if (timer) { clearTimeout(timer); push(); } };
  window.addEventListener("pagehide", flush);
  push();
  return () => {
    flush();
    unsubscribe();
    window.removeEventListener("pagehide", flush);
  };
}
