"use client";
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { deleteUser, type User } from "firebase/auth";
import { db } from "./client";

export interface Profile {
  name?: string; username?: string; phone?: string; district?: string; birthDate?: string;
  bio?: string; favoriteSurah?: string; favoriteQari?: string; photoData?: string | null;
}

export async function ensureProfile(user: User, name?: string) {
  const ref = doc(db(), "users", user.uid);
  if ((await getDoc(ref)).exists()) return;
  await setDoc(ref, { name: name ?? user.displayName ?? "", email: user.email, createdAt: serverTimestamp() }, { merge: true });
}

export const loadProfile = async (uid: string) => ((await getDoc(doc(db(), "users", uid))).data() ?? {}) as Profile;
export const saveProfile = (uid: string, profile: Profile) => setDoc(doc(db(), "users", uid), profile, { merge: true });

/** Removes this person's Firestore data, then the sign-in itself. The caller re-authenticates first. */
export async function deleteAccount(user: User) {
  const remove = async (list: Awaited<ReturnType<typeof getDocs>>) => Promise.all(list.docs.map((d) => deleteDoc(d.ref)));
  for (const name of ["sessions", "trustedDevices", "highlights"]) {
    await getDocs(collection(db(), "users", user.uid, name)).then(remove).catch(() => {});
  }
  await getDocs(query(collection(db(), "statuses"), where("uid", "==", user.uid))).then(remove).catch(() => {});
  await deleteDoc(doc(db(), "users", user.uid));
  await deleteUser(user);
}
