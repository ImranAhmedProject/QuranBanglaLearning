import type { Metadata } from "next";
import { localePath, type Locale } from "@/lib/i18n/config";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://quranbangla.vercel.app";

export function pageMetadata(lang: Locale, path: string, title: string, description: string): Metadata {
  const url = localePath(lang, path);
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: { bn: path, en: localePath("en", path), ar: localePath("ar", path), "x-default": path },
    },
    openGraph: { title, description, url, siteName: "Quran Bangla", locale: lang, type: "website", images: ["/icons/icon-512.png"] },
    twitter: { card: "summary", title, description, images: ["/icons/icon-512.png"] },
  };
}
