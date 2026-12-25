import Image from "next/image";
import type { ReactNode } from "react";
import styles from "./Auth.module.css";

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <div className={styles.box}>
        <Image className={styles.logo} src="/icons/icon-192.png" alt="Quran Bangla" width={72} height={72} />
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  );
}
