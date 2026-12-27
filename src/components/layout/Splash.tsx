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
    // Slow fonts or assets must never hold the page back.
    const cap = new Promise<void>((resolve) => setTimeout(resolve, 1800));
    Promise.race([Promise.all([loaded, document.fonts?.ready]), cap]).then(() => {
      setState("leaving");
      timer = setTimeout(() => setState("gone"), 450);
    });
    return () => clearTimeout(timer);
  }, []);

  if (state === "gone") return null;
  return (
    <div id="splash" className={`${styles.splash} ${state === "leaving" ? styles.leaving : ""}`} role="status" aria-label={brand}>
      <span className={styles.mark}><Image src="/icons/icon-512.png" alt="" width={64} height={64} priority /></span>
      <strong>{brand}</strong>
      <span>{tagline}</span>
      <i className={styles.loader} aria-hidden />
    </div>
  );
}
