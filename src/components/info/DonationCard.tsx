"use client";
import { useEffect, useState } from "react";
import { firebaseReady } from "@/lib/firebase/ready";
import styles from "./Info.module.css";

interface Config { enabled?: boolean; title?: string; message?: string; buttonText?: string; buttonLink?: string }

/** Shows the foundation appeal managed in Firestore at siteConfig/donationBanner. */
export function DonationCard() {
  const [config, setConfig] = useState<Config | null>(null);
  useEffect(() => {
    if (!firebaseReady) return;
    (async () => {
      const [{ doc, getDoc }, { db }] = await Promise.all([import("firebase/firestore"), import("@/lib/firebase/client")]);
      setConfig(((await getDoc(doc(db(), "siteConfig", "donationBanner"))).data() as Config) ?? null);
    })().catch(() => {});
  }, []);

  if (!config?.enabled || !/^https:\/\//.test(config.buttonLink ?? "")) return null;
  return (
    <aside className={styles.donate}>
      <h2>{config.title}</h2>
      <p>{config.message}</p>
      <a className="btn" href={config.buttonLink} target="_blank" rel="noopener noreferrer">{config.buttonText || "Donate"}</a>
    </aside>
  );
}
