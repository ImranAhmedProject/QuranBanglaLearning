"use client";
import { useEffect, useState } from "react";
import type { Place } from "@/lib/library/model";

export const PRAYERS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = (typeof PRAYERS)[number];
export type Times = Record<PrayerName, string>;

const day = (d = new Date()) => `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;

export async function fetchByCity(city: string, country: string, method: number): Promise<Place> {
  const res = await fetch(`https://api.aladhan.com/v1/timingsByCity/${day()}?${new URLSearchParams({ city, country, method: String(method) })}`);
  if (!res.ok) throw new Error("city");
  const { data } = await res.json();
  return { lat: data.meta.latitude, lon: data.meta.longitude, label: `${city}, ${country}` };
}

export function usePrayerTimes(place: Place | null, method: number) {
  const date = day();
  const url = place ? `https://api.aladhan.com/v1/timings/${date}?latitude=${place.lat}&longitude=${place.lon}&method=${method}` : "";
  const [result, setResult] = useState<{ url: string; times: Times | null }>({ url: "", times: null });

  useEffect(() => {
    if (!url) return;
    let alive = true;
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then(({ data }) => { if (alive) setResult({ url, times: data.timings as Times }); })
      .catch(() => { if (alive) setResult({ url, times: null }); });
    return () => { alive = false; };
  }, [url]);

  const current = result.url === url;
  return { times: current ? result.times : null, loading: Boolean(url) && !current, failed: Boolean(url) && current && !result.times };
}

export function nextPrayer(times: Times, now: Date) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const list = PRAYERS.filter((p) => p !== "Sunrise").map((name) => {
    const [h, m] = times[name].split(":").map((x) => parseInt(x, 10));
    return { name, at: h * 60 + m };
  });
  const upcoming = list.find((p) => p.at > minutes) ?? { ...list[0], at: list[0].at + 1440 };
  return { name: upcoming.name, inMinutes: upcoming.at - minutes };
}
