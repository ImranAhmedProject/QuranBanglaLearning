import { NextResponse, type NextRequest } from "next/server";
import surahs from "@data/quran/surahs.json";
import { findSurahByAlias } from "@/lib/alias";
import { isLocale, localePath } from "@/lib/i18n/config";

// Bengali lives at clean URLs (/surah); English and Arabic are prefixed (/en/surah).
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const parts = url.pathname.split("/").filter(Boolean);
  const prefix = isLocale(parts[0]) ? parts.shift()! : undefined;
  const lang = prefix && isLocale(prefix) ? prefix : "bn";
  const path = `/${parts.join("/")}`;

  if (/^\/sura(?!h$)[a-z-]+$/i.test(path)) {
    const surah = findSurahByAlias(path.slice(1), surahs);
    if (surah) {
      url.pathname = localePath(lang, `/surah/${surah.slug}`);
      return NextResponse.redirect(url, 308);
    }
  }
  if (prefix === "bn") {
    url.pathname = path;
    return NextResponse.redirect(url, 308);
  }
  if (!prefix) {
    url.pathname = `/bn${path === "/" ? "" : path}`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };
