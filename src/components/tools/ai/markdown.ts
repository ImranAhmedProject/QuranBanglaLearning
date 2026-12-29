// A small, safe subset of Markdown. The result is rendered as React elements, never as HTML.
export type Block =
  | { type: "p"; lines: string[] }
  | { type: "head"; text: string }
  | { type: "arabic"; text: string }
  | { type: "ul"; start: number; items: string[] }
  | { type: "ol"; start: number; items: string[] };

export type Span =
  | { type: "text" | "arabic"; text: string }
  | { type: "bold"; spans: Span[] }
  | { type: "ref"; text: string; key: string };

export const asciiDigits = (text: string) =>
  text.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x9e6)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));

const isArabicLine = (line: string) => {
  const arabic = line.match(/[\u0621-\u064a]/g)?.length ?? 0;
  const letters = line.match(/\p{L}/gu)?.length ?? 0;
  return arabic >= 4 && arabic > letters * 0.8;
};

export function parseBlocks(text: string, arabicInterface: boolean): Block[] {
  const blocks: Block[] = [];
  let open: Block | null = null;
  const push = (block: Block) => {
    blocks.push(block);
    open = block;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const current = open as Block | null;
    if (!line) {
      open = null;
      continue;
    }
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const numbered = /^([0-9০-৯٠-٩]{1,3})[.)।]\s+(.*)$/.exec(line);
    const head = /^#{1,6}\s+(.*)$/.exec(line);
    if (bullet) {
      if (current?.type === "ul") current.items.push(bullet[1]);
      else push({ type: "ul", start: 1, items: [bullet[1]] });
    } else if (numbered) {
      if (current?.type === "ol") current.items.push(numbered[2]);
      else push({ type: "ol", start: Number(asciiDigits(numbered[1])), items: [numbered[2]] });
    } else if (head) {
      blocks.push({ type: "head", text: head[1] });
      open = null;
    } else if (/^﴿[^﴾]+﴾[.،]?$/.test(line) || (!arabicInterface && isArabicLine(line))) {
      blocks.push({ type: "arabic", text: line });
      open = null;
    } else if (current?.type === "p") current.lines.push(line);
    else push({ type: "p", lines: [line] });
  }
  return blocks;
}

const INLINE = /(\*\*[^*]+\*\*|﴿[^﴿﴾]+﴾|[0-9০-৯٠-٩]{1,3}\s?[:：]\s?[0-9০-৯٠-٩]{1,3}(?:\s?[-–]\s?[0-9০-৯٠-٩]{1,3})?)/;

export function parseInline(text: string): Span[] {
  return text.split(INLINE).flatMap((part, i): Span[] => {
    if (!part) return [];
    if (i % 2 === 0) return [{ type: "text", text: part.replace(/(^|\s)\*([^*\s][^*]*)\*(?=$|[\s.,!?।])/g, "$1$2") }];
    if (part.startsWith("**")) return [{ type: "bold", spans: parseInline(part.slice(2, -2)) }];
    if (part.startsWith("﴿")) return [{ type: "arabic", text: part }];
    const [s, a] = asciiDigits(part).split(/[:：]/).map((x) => parseInt(x, 10));
    return [{ type: "ref", text: part, key: `${s}:${a}` }];
  });
}
