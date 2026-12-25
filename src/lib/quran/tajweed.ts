// Rule-of-thumb colouring carried over from the previous site. A visual aid, not a certified tajweed mushaf.
export type TajweedRule = "qalqalah" | "ghunnah" | "noon" | "madd";
export interface Segment { text: string; rule?: TajweedRule }

// Any first character (verses can open with the ۞ sign) followed by its combining marks.
const CLUSTER = /[\s\S][\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff]*/g;
const SUKUN = /[\u0652\u06e1]/;
const TANWEEN = /[\u064b-\u064d\u08f0-\u08f2]/;

function ruleFor(cluster: string, previous: string): TajweedRule | undefined {
  const base = cluster[0];
  const marks = cluster.slice(1);
  if ("قطبجد".includes(base) && SUKUN.test(marks)) return "qalqalah";
  if ("نم".includes(base) && marks.includes("\u0651")) return "ghunnah";
  if ((base === "ن" && SUKUN.test(marks)) || TANWEEN.test(marks)) return "noon";
  if (marks.includes("\u0653") || base === "آ") return "madd";
  if (!marks && ((base === "ا" && previous.includes("\u064e")) || (base === "و" && previous.includes("\u064f")) || (base === "ي" && previous.includes("\u0650")))) return "madd";
  return undefined;
}

export function tajweedSegments(text: string): Segment[] {
  const clusters = text.match(CLUSTER) ?? [];
  const segments: Segment[] = [];
  clusters.forEach((cluster, i) => {
    const rule = ruleFor(cluster, clusters[i - 1] ?? "");
    const last = segments.at(-1);
    if (last && last.rule === rule) last.text += cluster;
    else segments.push({ text: cluster, rule });
  });
  return segments;
}
