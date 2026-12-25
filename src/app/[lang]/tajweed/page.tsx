import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { ArabicText } from "@/components/reader/VerseCard";
import { TajweedToggle } from "@/components/tools/TajweedToggle";
import { metadataFor, pageContext, type LangParams, type Text3 } from "@/lib/page";
import { getSurah, getVerse } from "@/lib/quran/server";

export const generateMetadata = metadataFor("/tajweed", "tajweed", ["কলকলা, গুন্নাহ, নূন সাকিন ও মাদ্দ — উদাহরণসহ।", "Qalqalah, ghunnah, noon sakinah and madd with examples.", "أحكام التجويد بالأمثلة."]);

const rules: { id: "qalqalah" | "ghunnah" | "noon" | "madd"; ref: [number, number]; text: Text3 }[] = [
  { id: "qalqalah", ref: [112, 3], text: ["ق ط ب জ د — এই পাঁচ অক্ষরে সাকিন হলে প্রতিধ্বনির মতো ধাক্কা দিয়ে পড়তে হয়।", "When ق ط ب ج د carry no vowel they are pronounced with a slight echo.", "حروف قطب جد الساكنة تُقلقل."] },
  { id: "ghunnah", ref: [114, 6], text: ["নূন বা মীমে তাশদীদ থাকলে নাকের ভেতর থেকে দুই হরকত পরিমাণ টেনে পড়তে হয়।", "A doubled noon or meem is held with a nasal sound for two counts.", "النون والميم المشددتان تُغنّان بمقدار حركتين."] },
  { id: "noon", ref: [112, 4], text: ["নূন সাকিন বা তানভীনের পরের অক্ষর অনুযায়ী ইযহার, ইদগাম, ইকলাব বা ইখফা হয়।", "Noon sakinah and tanween are read clearly, merged, converted or hidden depending on the next letter.", "إظهار أو إدغام أو إقلاب أو إخفاء."] },
  { id: "madd", ref: [1, 7], text: ["মাদ্দের অক্ষর বা মাদ্দ চিহ্ন থাকলে আওয়াজ টেনে পড়তে হয়।", "Long vowels and the madd sign lengthen the sound.", "حروف المد وعلامته تُمدّ."] },
];

export default async function Page({ params }: LangParams) {
  const { lang, t, href, n, pick } = await pageContext(params);
  return (
    <div className="container narrow page">
      <PageHeader lang={lang} title={t("tajweed")} intro={t("tajweedNote")} path="/tajweed" />
      <TajweedToggle />
      {rules.map((rule) => {
        const verse = getVerse(...rule.ref)!;
        const surah = getSurah(verse.s);
        return (
          <section key={rule.id} className="card stack">
            <h2 className={`tj-${rule.id}`}>{t(rule.id)}</h2>
            <p>{pick(rule.text)}</p>
            <p className="arabic" lang="ar" style={{ fontSize: "2.1rem", textAlign: "right" }}><ArabicText text={verse.ar} tajweed /></p>
            <Link className="small muted" href={href(`/surah/${surah.slug}#ayah-${verse.a}`)}>{lang === "bn" ? surah.bn : surah.name} {n(verse.s)}:{n(verse.a)}</Link>
          </section>
        );
      })}
    </div>
  );
}
