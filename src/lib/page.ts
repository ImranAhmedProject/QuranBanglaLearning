import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, localePath, num } from "@/lib/i18n/config";
import type { MessageKey } from "@/lib/i18n/messages";
import { translator } from "@/lib/i18n/translate";
import { pageMetadata } from "@/lib/seo";

export type LangParams<T = object> = { params: Promise<{ lang: string } & T> };
export type Text3 = readonly [bn: string, en: string, ar: string];

export async function pageContext<T extends { lang: string }>(params: Promise<T>) {
  const values = await params;
  const { lang } = values;
  if (!isLocale(lang)) notFound();
  return {
    ...values,
    lang,
    t: translator(lang),
    href: (path: string) => localePath(lang, path),
    n: (value: number) => num(lang, value),
    pick: (text: Text3) => text[lang === "bn" ? 0 : lang === "en" ? 1 : 2],
  };
}

export const metadataFor = (path: string, title: MessageKey, description: Text3, index = true) =>
  async ({ params }: LangParams): Promise<Metadata> => {
    const { lang, t, pick } = await pageContext(params);
    const metadata = pageMetadata(lang, path, t(title), pick(description));
    return index ? metadata : { ...metadata, robots: { index: false } };
  };
