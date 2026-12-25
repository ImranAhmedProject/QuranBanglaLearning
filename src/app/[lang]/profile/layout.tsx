import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ProfileNav } from "@/components/profile/ProfileNav";
import styles from "@/components/profile/Profile.module.css";

export const metadata: Metadata = { robots: { index: false } };

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`container ${styles.layout}`}>
      <ProfileNav />
      <div className="stack">{children}</div>
    </div>
  );
}
