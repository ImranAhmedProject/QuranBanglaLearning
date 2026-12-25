"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import { localePath, num } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/translate";

const Context = createContext<Locale>("bn");

export function LocaleProvider({ lang, children }: { lang: Locale; children: ReactNode }) {
  return <Context.Provider value={lang}>{children}</Context.Provider>;
}

export function useLocale() {
  const lang = useContext(Context);
  return useMemo(
    () => ({ lang, t: translator(lang), href: (path: string) => localePath(lang, path), n: (value: number) => num(lang, value) }),
    [lang],
  );
}
