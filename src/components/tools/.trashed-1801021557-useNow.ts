"use client";
import { useSyncExternalStore } from "react";

const STEP = 30_000;
const subscribe = (tick: () => void) => {
  const timer = setInterval(tick, STEP);
  return () => clearInterval(timer);
};

/** Current time, refreshed every 30 seconds; null during server rendering. */
export function useNow(): Date | null {
  const slot = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / STEP), () => 0);
  return slot ? new Date(slot * STEP) : null;
}
