"use client";
import { useEffect, type RefObject } from "react";
import { addActivity, markRead, setLastRead } from "@/lib/library/actions";

/** Remembers where you are, which ayahs you have seen, and how long you actively read. */
export function useReadingTracker(container: RefObject<HTMLElement | null>, count: number) {
  useEffect(() => {
    const nodes = container.current?.querySelectorAll<HTMLElement>("[data-verse]") ?? [];
    let lastTimer: ReturnType<typeof setTimeout>;
    let seenTimer: ReturnType<typeof setTimeout>;
    const visible = new Set<string>();

    // The ayah crossing the middle of the screen is the one being read.
    const middle = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const [s, a] = (entry.target as HTMLElement).dataset.verse!.split(":").map(Number);
        clearTimeout(lastTimer);
        lastTimer = setTimeout(() => setLastRead(s, a), 1500);
      }
    }, { rootMargin: "-45% 0px -50% 0px" });

    const whole = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const key = (entry.target as HTMLElement).dataset.verse!;
        if (entry.isIntersecting) visible.add(key);
        else visible.delete(key);
      }
      clearTimeout(seenTimer);
      seenTimer = setTimeout(() => markRead([...visible]), 4000);
    }, { threshold: 0.9 });

    nodes.forEach((node) => { middle.observe(node); whole.observe(node); });

    let active = Date.now();
    const touch = () => { active = Date.now(); };
    const events = ["scroll", "pointerdown", "keydown"] as const;
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    const clock = setInterval(() => {
      if (!document.hidden && Date.now() - active < 120_000) addActivity(15);
    }, 15_000);

    return () => {
      middle.disconnect();
      whole.disconnect();
      clearTimeout(lastTimer);
      clearTimeout(seenTimer);
      clearInterval(clock);
      events.forEach((name) => window.removeEventListener(name, touch));
    };
  }, [container, count]);
}
