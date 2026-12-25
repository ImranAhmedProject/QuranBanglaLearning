"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import reciters from "@data/content/reciters.json";
import { addActivity } from "@/lib/library/actions";
import { getLibrary, useLibrary } from "@/lib/library/store";

export interface Track { s: number; a: number; g: number; title: string }
export interface Reciter { id: string; name: string; bn: string; style: string; audioType?: string; surahBase?: string }
export const RECITERS = reciters as Reciter[];

export function audioUrl(reciterId: string, track: Track): string {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  if (reciter.audioType === "surah") return `${reciter.surahBase}/${String(track.s).padStart(3, "0")}.mp3`;
  return `https://cdn.islamic.network/quran/audio/128/${reciter.id}/${track.g}.mp3`;
}

interface AudioState {
  current: Track | null; playing: boolean; failed: boolean; fullSurah: boolean;
  element: RefObject<HTMLAudioElement | null>;
  play: (queue: Track[], index?: number) => void;
  toggle: () => void; stop: () => void; step: (by: number) => void; seek: (seconds: number) => void;
}

const Context = createContext<AudioState | null>(null);
export function useAudio() {
  const value = useContext(Context);
  if (!value) throw new Error("useAudio needs AudioProvider");
  return value;
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const element = useRef<HTMLAudioElement | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const repeats = useRef(0);
  const reciter = useLibrary((l) => l.prefs.reciter);
  const rate = useLibrary((l) => l.prefs.rate);
  const current = queue[index] ?? null;
  const fullSurah = RECITERS.find((r) => r.id === reciter)?.audioType === "surah";

  const start = useCallback(() => {
    const audio = element.current;
    if (!audio) return;
    audio.playbackRate = getLibrary().prefs.rate;
    audio.play().catch(() => setPlaying(false));
  }, []);

  const load = useCallback((track: Track) => {
    const audio = element.current;
    if (!audio) return;
    setFailed(false);
    audio.src = audioUrl(getLibrary().prefs.reciter, track);
    start();
  }, [start]);

  const play = useCallback((next: Track[], at = 0) => {
    repeats.current = 0;
    setQueue(next);
    setIndex(at);
    if (next[at]) load(next[at]); // inside the click handler, so browsers allow it
  }, [load]);

  const step = useCallback((by: number) => {
    const to = index + by;
    if (queue[to]) { repeats.current = 0; setIndex(to); load(queue[to]); }
  }, [index, queue, load]);

  const toggle = useCallback(() => {
    const audio = element.current;
    if (!audio?.src) return;
    if (audio.paused) start(); else audio.pause();
  }, [start]);

  const seek = useCallback((seconds: number) => {
    if (element.current) element.current.currentTime = seconds;
  }, []);

  const stop = useCallback(() => {
    element.current?.pause();
    element.current?.removeAttribute("src");
    setQueue([]);
    setIndex(0);
    setPlaying(false);
  }, []);

  const ended = () => {
    const { repeat, autoNext } = getLibrary().prefs;
    repeats.current += 1;
    if (repeat === 0 || repeats.current < repeat) return start(); // 0 = repeat until stopped
    if (autoNext && queue[index + 1]) return step(1);
    setPlaying(false);
  };

  useEffect(() => { if (element.current) element.current.playbackRate = rate; }, [rate]);

  // A new reciter applies to whatever is playing right now.
  const lastReciter = useRef(reciter);
  useEffect(() => {
    if (lastReciter.current === reciter) return;
    lastReciter.current = reciter;
    if (current && element.current && !element.current.paused) load(current);
  }, [reciter, current, load]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => { if (document.hidden) addActivity(15); }, 15000);
    return () => clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    if (!current || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title, artist: RECITERS.find((r) => r.id === reciter)?.name, album: "Quran Bangla",
      artwork: [{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }],
    });
    navigator.mediaSession.setActionHandler("play", start);
    navigator.mediaSession.setActionHandler("pause", () => element.current?.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => step(-1));
    navigator.mediaSession.setActionHandler("nexttrack", () => step(1));
  }, [current, reciter, step, start]);

  const value = useMemo(
    () => ({ current, playing, failed, fullSurah, element, play, toggle, stop, step, seek }),
    [current, playing, failed, fullSurah, play, toggle, stop, step, seek],
  );

  return (
    <Context.Provider value={value}>
      {children}
      <audio ref={element} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={ended}
        onError={() => { if (element.current?.getAttribute("src")) { setFailed(true); setPlaying(false); } }} />
    </Context.Provider>
  );
}
