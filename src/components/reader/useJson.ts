"use client";
import { useEffect, useState } from "react";

const cache = new Map<string, Promise<unknown>>();

function load(url: string) {
  let request = cache.get(url);
  if (!request) {
    request = fetch(url).then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    });
    request.catch(() => cache.delete(url));
    cache.set(url, request);
  }
  return request;
}

/** Fetches static JSON files once and returns those that have arrived, keyed by URL. */
export function useJson<T>(urls: string[]): Record<string, T> {
  const [data, setData] = useState<Record<string, T>>({});
  const key = urls.join("|");
  useEffect(() => {
    let alive = true;
    for (const url of key ? key.split("|") : []) {
      load(url).then((value) => { if (alive) setData((d) => ({ ...d, [url]: value as T })); }).catch(() => {});
    }
    return () => { alive = false; };
  }, [key]);
  return data;
}
