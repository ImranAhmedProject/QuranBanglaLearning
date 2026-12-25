"use client";
import type { User } from "firebase/auth";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { firebaseReady } from "@/lib/firebase/ready";
import { migrateLegacy } from "@/lib/library/legacy";
import { emptyLibrary } from "@/lib/library/model";
import { getLibrary, setLibrary } from "@/lib/library/store";

interface AuthState { user: User | null; loading: boolean; ready: boolean; syncFailed: boolean }
const Context = createContext<AuthState>({ user: null, loading: firebaseReady, ready: firebaseReady, syncFailed: false });
export const useAuth = () => useContext(Context);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: firebaseReady, ready: firebaseReady, syncFailed: false });

  useEffect(() => {
    void migrateLegacy();
    if (!firebaseReady) return;
    let stopAuth = () => {};
    let stopSync = () => {};
    let cancelled = false;
    (async () => {
      const [{ onAuthStateChanged }, { auth }, { startSync }] = await Promise.all([
        import("firebase/auth"), import("@/lib/firebase/client"), import("@/lib/firebase/sync"),
      ]);
      if (cancelled) return;
      stopAuth = onAuthStateChanged(auth(), async (user) => {
        stopSync();
        stopSync = () => {};
        setState((s) => ({ ...s, user, loading: false, syncFailed: false }));
        if (user) {
          const failed = () => setState((s) => ({ ...s, syncFailed: true }));
          try {
            stopSync = await startSync(user.uid, failed);
          } catch {
            failed();
          }
        } else if (getLibrary().owner) {
          setLibrary({ ...emptyLibrary(), prefs: getLibrary().prefs }); // signed out: remove personal data
        }
      });
    })().catch(() => setState((s) => ({ ...s, loading: false, syncFailed: true })));
    return () => {
      cancelled = true;
      stopAuth();
      stopSync();
    };
  }, []);

  return <Context.Provider value={state}>{children}</Context.Provider>;
}
