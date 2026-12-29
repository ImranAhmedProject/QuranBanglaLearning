// Server-only: finds what the question is about in the bundled, validated Quran data.
import { normalizeArabic } from "@/lib/quran/search";
import { getAllVerses, getContent, getSurah, getSurahs, getVerse } from "@/lib/quran/server";
import type { Locale } from "@/lib/i18n/config";
import type { Verse } from "@/lib/types";
import type { Source, Turn } from "./protocol";
import { tafsirBlock, tafsirSource, verseBlock, verseSource } from "./sources";
import { fold, foldBengali } from "./text";

export interface VerseRef { s: number; from: number; to: number }

/** A RegExp written in ordinary spelling that matches folded text. */
const re = (source: string, flags = "u") => new RegExp(foldBengali(source), flags);

/* ---------- surah names ---------- */

const ALIASES: Record<number, string[]> = {
  1: ["ফাতেহা", "fatiha", "fateha"], 2: ["বাকারাহ", "baqara"], 3: ["আল ইমরান", "আলে ইমরান", "imran"],
  9: ["তওবা", "বারাআত", "tauba", "taubah"], 17: ["ইসরা", "বনী ইসরাঈল", "bani israil", "isra"], 18: ["কাহাফ", "kahaf"],
  36: ["ইয়াসিন", "ইয়াছিন", "yaseen", "yasin"], 40: ["মুমিন", "গাফির"], 41: ["ফুসসিলাত", "হামিম সাজদা"],
  55: ["রহমান", "rahman"], 56: ["ওয়াকিয়াহ", "waqia"], 67: ["মুলক", "mulk"], 76: ["দাহর", "ইনসান"],
  94: ["ইনশিরাহ", "আলাম নাশরাহ", "inshirah"], 108: ["কাওসার", "কাউসার", "kawsar", "kausar"], 110: ["নাসর", "নাছর", "নছর"],
  111: ["লাহাব", "মাসাদ", "lahab"], 112: ["ইখলাস", "ikhlas"], 113: ["ফালাক", "falaq"], 114: ["নাস"],
};

const foldName = (text: string) =>
  fold(text).replace(/ক্ব/g, "ক").replace(/ত্ব/g, "ত").replace(/ছ/g, "স").replace(/[\s\-'’`()]/g, "");

const latinSkeleton = (text: string) =>
  text.toLowerCase().replace(/[^a-z]/g, "").replace(/ee/g, "i").replace(/oo/g, "u").replace(/(.)\1+/g, "$1").replace(/h$/, "");

const LATIN_ARTICLE = /^(al|an|ar|as|at|ash|ad|az|adh|ath)(?=[a-z]{2})/;

let names: { n: number; bn: string[]; en: Set<string>; ar: Set<string> }[] | undefined;

function surahNames() {
  return (names ??= getSurahs().map((s) => {
    const alias = ALIASES[s.n] ?? [];
    const bnParts = s.bn.split(/[()]/).map((x) => x.trim()).filter(Boolean);
    const bn = [...bnParts, ...bnParts.map((x) => x.replace(/^(আল|আন|আর|আস|আশ|আত|আদ|আয)-/, "")), ...alias.filter((x) => !/[a-z]/i.test(x))];
    const latin = [s.name, s.slug, ...alias.filter((x) => /[a-z]/i.test(x))];
    const en = new Set(latin.flatMap((x) => [latinSkeleton(x), latinSkeleton(x.toLowerCase().replace(/[^a-z]/g, "").replace(LATIN_ARTICLE, ""))]));
    const arabic = normalizeArabic(s.ar);
    return { n: s.n, bn: [...new Set(bn.map(foldName))], en, ar: new Set([arabic, arabic.replace(/^ال(?=\S)/, "")]) };
  }));
}

const MARKER = re("(সূরা|সুরা)(হ)?|surah|sura[ht]?\\b|سورة|سوره", "gu");

/** The surah named right after (or right before) a "surah" word, so that ordinary words are not mistaken for names. */
function surahAt(text: string, start: number, end: number): { n: number; rest: string } | undefined {
  const after = text.slice(end, end + 60).replace(/^[\s:ঃ\-]+/, "");
  const number = /^(?:নং|নম্বর|no\.?|number)?\s*(\d{1,3})(?![\d:])/.exec(after);
  if (number && Number(number[1]) >= 1 && Number(number[1]) <= 114) return { n: Number(number[1]), rest: after.slice(number[0].length) };

  const before = text.slice(Math.max(0, start - 30), start).trim();
  if (/^[a-z]/.test(after) || /[a-z]$/.test(before)) {
    const words = after.match(/[a-z']+/g)?.slice(0, 4) ?? [];
    for (let size = words.length; size > 0; size--) {
      const joined = words.slice(0, size).join("").replace(/'s$|'/g, "");
      const keys = [latinSkeleton(joined), latinSkeleton(joined.replace(LATIN_ARTICLE, ""))];
      const found = surahNames().find((s) => keys.some((k) => k.length > 1 && s.en.has(k)));
      if (found) return { n: found.n, rest: after.split(words[size - 1]).slice(1).join(words[size - 1]) };
    }
    const previous = before.match(/[a-z']+/g)?.slice(-3) ?? [];
    for (let size = previous.length; size > 0; size--) {
      const key = latinSkeleton(previous.slice(-size).join(""));
      const found = surahNames().find((s) => key.length > 1 && s.en.has(key));
      if (found) return { n: found.n, rest: after };
    }
    return undefined;
  }
  if (/^[\u0621-\u064a]/.test(after)) {
    const words = normalizeArabic(after).split(/[^\u0621-\u064a]+/).filter(Boolean).slice(0, 2);
    for (let size = words.length; size > 0; size--) {
      const joined = words.slice(0, size).join(" ");
      const found = surahNames().find((s) => s.ar.has(joined) || s.ar.has(joined.replace(/^ال(?=\S)/, "")));
      if (found) return { n: found.n, rest: after.slice(joined.length) };
    }
    return undefined;
  }
  const head = foldName(after);
  const tail = foldName(before);
  let best: { n: number; length: number; before: boolean } | undefined;
  for (const s of surahNames()) {
    for (const name of s.bn) {
      if (name.length < 2) continue;
      const hit = head.startsWith(name) ? false : tail.endsWith(name) ? true : undefined;
      if (hit !== undefined && (!best || name.length > best.length || (best.before && !hit))) best = { n: s.n, length: name.length, before: hit };
    }
  }
  return best && { n: best.n, rest: after };
}

/* ---------- references ---------- */

const AYAH = "(?:আয়াতে?র?|ayah|ayat|aya|verses?|الآية|آية|اية)";
const NUMBER_WORD = "(?:নং|নম্বর|number|no\\.?|رقم)?";
const AYAH_THEN_NUMBER = re(`${AYAH}\\s*${NUMBER_WORD}\\s*(\\d{1,3})(?:\\s*(?:-|–|থেকে|to|إلى)\\s*(\\d{1,3}))?`);
const NUMBER_THEN_AYAH = re(`(\\d{1,3})(?:\\s*(?:-|–|থেকে|to)\\s*(\\d{1,3}))?\\s*(?:নং|নম্বর|তম|th|nd|rd|st)?\\s*${AYAH}`);
const KURSI = re("আয়াতুল\\s*কুর[সছ]ি|ayat(?:ul|\\s*al)?[\\s-]*(?:al[\\s-]*)?kursi|آية الكرسي|اية الكرسي");
const COLON = /(\d{1,3})\s*[:：]\s*(\d{1,3})(?!\d)(?:\s*[-–—]\s*(\d{1,3})(?!\d))?(?!\s*(?:am|pm|টা|মিনিট))/g;
/** "verse 5 of surah al-Fatihah", "আয়াত ৫, সূরা ফাতিহা" — the number comes before the surah word. */
const AYAH_BEFORE_SURAH = re(`(?:${AYAH}\\s*${NUMBER_WORD}\\s*(\\d{1,3})|(\\d{1,3})\\s*(?:নং|নম্বর|তম|th|nd|rd|st)?\\s*${AYAH})\\s*(?:of|in|,|।|من)?\\s*(?:the\\s+)?$`);

function ref(s: number, from: number, to = from): VerseRef | null {
  const surah = getSurah(s);
  if (!surah || from < 1 || from > surah.count) return null;
  return { s, from, to: Math.max(from, Math.min(to, surah.count, from + 9)) };
}

/** "2:255", "সূরা বাকারার ২৫৫ নং আয়াত", "Surah al-Kahf verse 10", "আয়াতুল কুরসি" … */
export function findReferences(text: string): VerseRef[] {
  const folded = fold(text);
  const found: (VerseRef | null)[] = [];
  for (const m of folded.matchAll(COLON)) found.push(ref(Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : undefined));
  if (KURSI.test(folded)) found.push(ref(2, 255));
  for (const m of folded.matchAll(MARKER)) {
    const surah = surahAt(folded, m.index, m.index + m[0].length);
    if (!surah) continue;
    const near = surah.rest.slice(0, 50).split(MARKER)[0];
    const ayah = AYAH_THEN_NUMBER.exec(near) ?? NUMBER_THEN_AYAH.exec(near);
    if (ayah) {
      found.push(ref(surah.n, Number(ayah[1]), ayah[2] ? Number(ayah[2]) : undefined));
      continue;
    }
    const earlier = AYAH_BEFORE_SURAH.exec(folded.slice(Math.max(0, m.index - 30), m.index));
    if (earlier) found.push(ref(surah.n, Number(earlier[1] ?? earlier[2])));
  }
  const seen = new Set<string>();
  return found.filter((r): r is VerseRef => {
    if (!r || seen.has(`${r.s}:${r.from}`)) return false;
    seen.add(`${r.s}:${r.from}`);
    return true;
  });
}

/** Surahs named without an ayah number. */
export function findSurahMentions(text: string): number[] {
  const folded = fold(text);
  const found = [...folded.matchAll(MARKER)].flatMap((m) => surahAt(folded, m.index, m.index + m[0].length)?.n ?? []);
  return [...new Set(found)];
}

/* ---------- keyword search ---------- */

const TOPICS: [ask: string, find: string, anchors: string][] = [
  ["ধৈর্য সবর ছবর patience patient صبر الصبر", "ধৈর্য সবর ছবর patien صبر", "2:153 2:155 3:200 39:10 103:3"],
  ["নামাজ নামায সালাত ছালাত prayer salah salat صلاة الصلاة", "নামায নামাজ সালাত prayer صلوه صلاه", "2:43 29:45 20:14 2:238 4:103"],
  ["রোজা রোযা সিয়াম রমজান রমযান fasting ramadan صيام الصوم", "রোযা রোজা সিয়াম রমযান fasting ramad صيام رمضان", "2:183 2:185 2:184"],
  ["যাকাত জাকাত zakat zakah زكاة الزكاة", "যাকাত zakah زكوه زكاه", "2:43 9:60 9:103 2:110"],
  ["দান সদকা সাদাকা charity sadaqah صدقة الإنفاق", "দান সদকা ব্যয় charit spend صدقه ينفقون", "2:261 3:92 2:274 2:271"],
  ["তাওবা তওবা অনুশোচনা repentance repent توبة التوبة", "তওবা তাওবা অনুতপ্ত repent توب", "39:53 66:8 25:70 4:17 9:104"],
  ["ক্ষমা মাফ মাগফিরাত forgiveness forgive مغفرة العفو", "ক্ষমা forgiv غفر عفو", "39:53 3:135 24:22 3:133"],
  ["পিতামাতা পিতা-মাতা মা-বাবা বাবা-মা মাতাপিতা parents والدين الوالدين", "পিতা-মাতা পিতামাতা parents والدين ولديه", "17:23 17:24 31:14 29:8 46:15"],
  ["জান্নাত বেহেশত paradise jannah الجنة", "জান্নাত বেহেশ paradise garden جنت الجنه", "3:133 2:25 32:17 55:46"],
  ["জাহান্নাম দোযখ দোজখ hell jahannam النار جهنم", "জাহান্নাম দোযখ hellfire hell جهنم", "66:6 2:24"],
  ["রিযিক রিজিক জীবিকা provision sustenance rizq الرزق رزق", "রিযিক রুজী জীবিকা provision رزق", "65:3 11:6 51:58"],
  ["কৃতজ্ঞতা শোকর শুকর gratitude thankful grateful الشكر", "কৃতজ্ঞ grateful gratitude شكر", "14:7 2:152 31:12"],
  ["তাকওয়া পরহেজগারী পরহেযগারী taqwa piety التقوى", "পরহেযগার তাকওয়া righteous fear تقو متقين", "3:102 49:13 2:197"],
  ["জ্ঞান ইলম knowledge العلم", "জ্ঞান knowledge علم", "96:1 20:114 58:11 39:9"],
  ["দোয়া দুআ প্রার্থনা dua supplication الدعاء دعاء", "দোয়া প্রার্থনা supplicat invok دعاء ادعوني", "2:186 40:60 7:55"],
  ["সুদ রিবা interest usury riba الربا", "সুদ interest usury ربو ربا", "2:275 2:278 3:130"],
  ["ন্যায় ইনসাফ ন্যায়বিচার justice العدل", "ন্যায় ইনসাফ justice عدل قسط", "4:135 5:8 16:90"],
  ["মৃত্যু মরণ death الموت", "মৃত্যু death موت", "3:185 21:35 62:8 4:78"],
  ["কিয়ামত আখিরাত আখিরাহ পরকাল hereafter resurrection judgement القيامة الآخرة", "কিয়ামত আখেরাত পরকাল resurrection hereafter قيمه اخره", "99:7 99:8 22:1 75:1"],
  ["তাওহীদ একত্ববাদ tawhid oneness التوحيد", "একক অদ্বিতীয় একমাত্র one احد وحد", "112:1 2:163 59:22"],
  ["হিজাব পর্দা hijab veil modesty الحجاب", "পর্দা দৃষ্টি নত veil modest حجاب خمر", "24:30 24:31 33:59"],
  ["হজ হজ্জ উমরা hajj umrah الحج", "হজ্জ হজ্ব pilgrim hajj حج عمره", "3:97 2:196 2:197 22:27"],
  ["বিয়ে বিবাহ স্বামী স্ত্রী marriage spouse wife husband الزواج النكاح", "বিবাহ স্ত্রী স্বামী marri wives spouse نكح ازوج", "30:21 4:19 24:32"],
  ["এতিম ইয়াতিম orphan اليتيم اليتامى", "এতীম ইয়াতীম orphan يتيم يتم", "93:9 4:10 107:2 2:220"],
  ["গীবত অপবাদ backbiting slander الغيبة", "গীবত অপবাদ backbit slander يغتب", "49:12 104:1"],
  ["অহংকার গর্ব arrogance pride الكبر", "অহংকার arrogan كبر مختال", "31:18 17:37 4:36"],
  ["হতাশা নিরাশা দুশ্চিন্তা কষ্ট anxiety sadness despair القلق الحزن", "নিরাশ স্বস্তি দুঃখ কষ্ট despair ease grieve ييس يسر حزن", "94:5 94:6 13:28 39:53 2:286 9:40"],
];

const STOPWORDS = new Set(
  fold(
    "কুরআন কুরআনে কোরআন কোরআনে আয়াত আয়াতে আয়াতগুলো সম্পর্কে বিষয়ে বিষয় নিয়ে কি কী কেন কিভাবে কীভাবে কোন কোনো বলা আছে বলে বলেছে বলুন দেখান দেখাও দাও দিন আমাকে আমি আল্লাহ এই ওই সেই একটি এবং বা থেকে করে করা করুন হয় হবে তার তাদের আমার আপনি তুমি দয়া শিক্ষা অর্থ ব্যাখ্যা তাফসীর তাফসির সূরা সুরা " +
      "quran koran ayah ayat verse verses about what does say says said the a an of in on to is are be me show give tell please explain meaning surah tafsir how why which some and or with for from islam allah " +
      "hello there this that these those thanks thank you have been can could would should will was were did your our their its help know want story " +
      "সালাম আসসালামু আলাইকুম ধন্যবাদ কেমন ভালো হ্যাঁ জানতে চাই পারি পারেন কাহিনী ঘটনা ইসলাম ইসলামে ইসলামের " +
      "القرآن آية الآية آيات الآيات عن في ما هو هي أرني اشرح كيف لماذا الله سورة تفسير",
  ).split(" "),
);

const BN_SUFFIX = re("(গুলোতে|গুলোর|গুলো|সমূহ|দেরকে|দের|েরা|ের|কে|তে|রা|র|ে)$");

const stem = (word: string) => {
  const cut = word.replace(BN_SUFFIX, "");
  if (cut.length >= 3 && cut !== word) return cut;
  return /^[a-z]{5,}$/.test(word) ? word.replace(/(ing|ed|es|s)$/, "") : word;
};

let topics: { ask: string[]; find: string[]; anchors: string[] }[] | undefined;
const topicList = () =>
  (topics ??= TOPICS.map(([ask, find, anchors]) => ({ ask: fold(ask).split(" "), find: fold(find).split(" "), anchors: anchors.split(" ") })));

function queryGroups(query: string) {
  const words = fold(query).split(/[^\p{L}\p{M}\p{N}-]+/u).filter(Boolean);
  const groups: { terms: string[]; topic: boolean; anchors: string[] }[] = [];
  for (const word of words) {
    const short = stem(word);
    // Latin words must match whole ("hello" is not "hell"); Bengali and Arabic words may carry suffixes.
    const topic = topicList().find((t) =>
      t.ask.some((a) => word === a || short === a || (/^[a-z]/.test(a) ? word === `${a}s` : a.length > 3 && word.startsWith(a))),
    );
    if (topic) {
      if (!groups.some((g) => g.terms === topic.find)) groups.push({ terms: topic.find, topic: true, anchors: topic.anchors });
    } else if (!STOPWORDS.has(word) && !STOPWORDS.has(short) && short.length > 3) groups.push({ terms: [short], topic: false, anchors: [] });
  }
  return groups;
}

let index: { v: Verse; text: string }[] | undefined;
const verseIndex = () =>
  (index ??= getAllVerses().map((v) => ({ v, text: `${fold(v.bn)}\n${v.en.toLowerCase()}\n${normalizeArabic(v.ar)}` })));

/** Well-known verses of the asked topic first, then the best keyword matches from the translations. */
export function searchVerses(query: string, { surah, limit = 6 }: { surah?: number; limit?: number } = {}): Verse[] {
  const groups = queryGroups(query);
  if (!groups.length) return [];
  const rows = verseIndex();
  const hits = groups.map((g) => rows.map((row) => g.terms.reduce((n, t) => n + (row.text.includes(t) ? 1 : 0), 0)));
  const frequency = hits.map((h) => h.filter(Boolean).length);
  const weight = frequency.map((n) => Math.log(rows.length / (1 + n)));
  const hasTopic = groups.some((g) => g.topic);
  const ranked: { v: Verse; score: number }[] = [];
  rows.forEach(({ v }, i) => {
    if (surah && v.s !== surah) return;
    let score = 0;
    let relevant = false;
    groups.forEach((g, k) => {
      if (!hits[k][i]) return;
      // Matching in both translations is a stronger signal than matching once.
      score += 4 + weight[k] * (g.topic ? 2 : 1) * (1 + 0.25 * (hits[k][i] - 1));
      // A verse must contain the topic, or else a reasonably specific word of the question.
      relevant ||= hasTopic ? g.topic : frequency[k] < rows.length / 12;
    });
    if (relevant) ranked.push({ v, score: score - v.en.length / 4000 });
  });
  ranked.sort((a, b) => b.score - a.score || a.v.g - b.v.g);

  const anchored = groups.flatMap((g) => g.anchors).flatMap((key) => {
    const [s, a] = key.split(":").map(Number);
    const v = getVerse(s, a);
    return v && (!surah || v.s === surah) ? [v] : [];
  });
  return [...new Set([...anchored.slice(0, Math.max(3, limit - 2)), ...ranked.map((r) => r.v), ...anchored])].slice(0, limit);
}

/* ---------- retrieval for one question ---------- */

const ASKS_TAFSIR = re("তাফসীর|তাফসির|ব্যাখ্যা|শানে নুযূল|প্রেক্ষাপট|tafsir|tafseer|explain|explanation|context of|تفسير|فسر|اشرح");
const COMPARES = re("তুলনা|পার্থক্য|compare|comparison|difference|قارن|الفرق");
const ABOUT_QURAN = re("কুরআন|কোরআন|আয়াত|quran|koran|verses?\\b|ayah|ayat|القرآن|آية|آيات");
const FOLLOW_UP = re("^.{0,25}$|এই|এটা|এটি|এর|সেই|ওই|আগের|বাকি|আরও|\\b(this|that|it|these|more|previous|same)\\b|هذا|هذه|ذلك|المزيد");

export interface Retrieved { blocks: string[]; sources: Source[]; asked: string[] }

export async function retrieve(
  { question, lang, s, a, history }: { question: string; lang: Locale; s?: number; a?: number; history: Turn[] },
): Promise<Retrieved> {
  const blocks: string[] = [];
  const sources: Source[] = [];
  const added = new Set<string>();
  const add = (v: Verse | undefined, label?: string) => {
    if (!v || added.has(`${v.s}:${v.a}`) || added.size >= 14) return;
    added.add(`${v.s}:${v.a}`);
    blocks.push(verseBlock(v, lang, label));
    sources.push(verseSource(v, lang));
  };
  const asked: string[] = [];
  const addRange = (r: VerseRef) => {
    for (let n = r.from; n <= r.to; n++) {
      add(getVerse(r.s, n));
      asked.push(`${r.s}:${n}`);
    }
  };

  const selected = s && a ? getVerse(s, a) : undefined;
  add(selected, "VERIFIED AYAH");

  let refs = findReferences(question);
  refs.slice(0, 4).forEach(addRange);
  const folded = fold(question);
  const mentions = refs.length ? [] : findSurahMentions(question);

  for (const n of mentions.slice(0, 2)) {
    const surah = getSurah(n);
    const info = getContent<Record<string, { about?: string }>>("surah-info")[String(n)];
    blocks.push(
      `[SURAH ${n}: ${surah.name} (${surah.bn}, ${surah.ar}) — ${surah.count} ayahs, ${surah.type}]` +
        (info?.about ? `\nSite summary (not a tafsir): ${info.about.slice(0, 900)}` : ""),
    );
    if (surah.count <= 11) addRange({ s: n, from: 1, to: surah.count });
  }

  // A follow-up such as "এর তাফসীর বলুন" refers to the last verse discussed. Those verses are
  // context for the model only: they are not listed as sources unless the answer cites them.
  if (!refs.length && !mentions.length && !selected && FOLLOW_UP.test(folded) && !queryGroups(question).some((g) => g.topic)) {
    for (const turn of [...history].reverse()) {
      refs = findReferences(turn.text).slice(0, 3);
      if (refs.length) break;
    }
    for (const r of refs) for (let n = r.from; n <= r.to; n++) add(getVerse(r.s, n));
  }

  if (!added.size && !mentions.length && (ABOUT_QURAN.test(folded) || queryGroups(question).some((g) => g.topic))) {
    searchVerses(question, { limit: 5 }).forEach((v) => add(v));
  }

  const target = selected ?? (refs.length === 1 && refs[0].from === refs[0].to ? getVerse(refs[0].s, refs[0].from) : undefined);
  if (target && ASKS_TAFSIR.test(folded)) {
    const books = {
      bn: ["bn-tafseer-ibn-e-kaseer", "bn-tafsir-abu-bakr-zakaria"],
      en: ["en-tafisr-ibn-kathir", "en-tafsir-maarif-ul-quran"],
      ar: ["ar-tafsir-muyassar", "ar-tafsir-al-tabari"],
    }[lang].slice(0, COMPARES.test(folded) ? 2 : 1);
    const found = await Promise.all(books.map((id) => tafsirSource(id, target.s, target.a, books.length > 1 ? 1600 : 2200)));
    for (const t of found) {
      if (t?.kind !== "tafsir") continue;
      blocks.push(tafsirBlock(t));
      sources.push(t);
    }
  }
  return { blocks, sources, asked };
}

/** Questions that benefit from the stronger model in "auto" mode. */
export const isComplex = (question: string) =>
  question.length > 260 || COMPARES.test(fold(question)) || re("বিশ্লেষণ|গভীর|analy[sz]e|in depth|حلل").test(fold(question));
