// Script-aware normalisation used to match user wording against the bundled Quran data.
import { toAsciiDigits } from "@/lib/quran/search";

export { toAsciiDigits };

/** Folds common Bengali spelling variants (নামায/নামাজ, ধৈর্য্য/ধৈর্য, ী/ি …). Apply to both sides of a match. */
export const foldBengali = (text: string) =>
  text
    .normalize("NFC")
    .replace(/[\u200c\u200d]/g, "")
    .replace(/র্য্য/g, "র্য")
    .replace(/\u09af\u09bc\u09cd\u09af\u09be?/g, "\u09af\u09bc") // নিয়্যাত = নিয়ত
    .replace(/ী/g, "ি")
    .replace(/ূ/g, "ু")
    .replace(/ণ/g, "ন")
    .replace(/[শষ]/g, "স")
    .replace(/য(?!\u09bc)/g, "জ")
    .replace(/ৎ/g, "ত");

export const fold = (text: string) => foldBengali(toAsciiDigits(text)).toLowerCase();

const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640]/g;

/**
 * A letters-only form of Quranic Arabic that matches both Uthmani and everyday spelling:
 * marks, alefs, hamza seats, spaces and doubled letters are removed.
 */
export const arabicSkeleton = (text: string) =>
  text
    .normalize("NFC")
    .replace(/\u0648\u0670/g, "\u0627")
    .replace(MARKS, "")
    .replace(/[أإآٱا]/g, "")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\u0621-\u064a]/g, "")
    .replace(/ء/g, "")
    .replace(/(.)\1+/g, "$1");
