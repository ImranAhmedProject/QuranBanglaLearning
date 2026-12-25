"use client";
import { useEffect, type ReactNode } from "react";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { PlayerBar } from "@/components/audio/PlayerBar";
import type { Locale } from "@/lib/i18n/config";
import { useLibrary } from "@/lib/library/store";
import { AuthProvider } from "./AuthProvider";
import { LocaleProvider } from "./LocaleProvider";

function ThemeController() {
  const theme = useLibrary((l) => l.prefs.theme);
  const accent = useLibrary((l) => l.prefs.accent);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") delete root.dataset.theme;
    else root.dataset.theme = theme;
    if (accent) root.style.setProperty("--accent", accent);
    else root.style.removeProperty("--accent");
  }, [theme, accent]);
  return null;
}

/** The previous site registered a service worker; updating it loads /sw.js, which removes itself. */
function RetireOldServiceWorker() {
  useEffect(() => {
    navigator.serviceWorker?.getRegistrations().then((list) => list.forEach((r) => void r.update())).catch(() => {});
  }, []);
  return null;
}

export function Providers({ lang, children }: { lang: Locale; children: ReactNode }) {
  return (
    <LocaleProvider lang={lang}>
      <AuthProvider>
        <AudioProvider>
          <ThemeController />
          <RetireOldServiceWorker />
          {children}
          <PlayerBar />
        </AudioProvider>
      </AuthProvider>
    </LocaleProvider>
  );
}
