export const LOCALES = ["bn", "en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export const isLocale = (value: string | undefined): value is Locale => LOCALES.includes(value as Locale);
export const direction = (lang: Locale) => (lang === "ar" ? "rtl" : "ltr");

export function localePath(lang: Locale, path: string): string {
  if (lang === "bn") return path;
  return path === "/" ? `/${lang}` : `/${lang}${path}`;
}

/** Path without its language prefix, for the language switcher and active links. */
export function stripLocale(pathname: string): string {
  const parts = pathname.split("/").filter(Boolean);
  if (isLocale(parts[0])) parts.shift();
  return `/${parts.join("/")}`;
}

const intl = { bn: "bn-BD", en: "en-US", ar: "ar-EG" } as const;
export const intlLocale = (lang: Locale) => intl[lang];
export const num = (lang: Locale, value: number) => value.toLocaleString(intl[lang], { useGrouping: false });
