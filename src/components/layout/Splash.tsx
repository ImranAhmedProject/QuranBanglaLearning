"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "./Splash.module.css";

/** Covers the first load only; it leaves as soon as the page and its fonts are really ready. */
export function Splash({ brand, tagline }: { brand: string; tagline: string }) {
  const [state, setState] = useState<"loading" | "leaving" | "gone">("loading");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const loaded = new Promise<void>((resolve) => {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", () => resolve(), { once: true });
    });
    Promise.all([loaded, document.fonts?.ready]).then(() => {
      setState("leaving");
      timer = setTimeout(() => setState("gone"), 450);
    });
    return () => clearTimeout(timer);
  }, []);

  if (state === "gone") return null;
  return (
    <div id="splash" className={`${styles.splash} ${state === "leaving" ? styles.leaving : ""}`} role="status" aria-label={brand}>
      <span className={styles.mark}><Image src="/icons/icon-512.png" alt="" width={112} height={112} priority /></span>
      <strong>{brand}</strong>
      <span>{tagline}</span>
      <i className={styles.loader} aria-hidden />
    </div>
  );
}
