import Link from "next/link";
import { Fragment } from "react";
import styles from "../AiChat.module.css";
import { parseBlocks, parseInline, type Span } from "./markdown";

type Links = Map<string, string>;

function Inline({ spans, links }: { spans: Span[]; links: Links }) {
  return spans.map((span, i) => {
    if (span.type === "bold") return <strong key={i}><Inline spans={span.spans} links={links} /></strong>;
    if (span.type === "arabic") return <bdi key={i} lang="ar" dir="rtl" className={styles.arabicInline}>{span.text}</bdi>;
    if (span.type === "ref" && links.has(span.key)) return <Link key={i} className={styles.ref} href={links.get(span.key)!}>{span.text}</Link>;
    return <Fragment key={i}>{span.text}</Fragment>;
  });
}

/** `links` holds only verified verses, so a made-up reference never becomes a link. */
export function Answer({ text, links, arabicInterface }: { text: string; links: Links; arabicInterface: boolean }) {
  const inline = (value: string) => <Inline spans={parseInline(value)} links={links} />;
  return (
    <div className={styles.answer}>
      {parseBlocks(text, arabicInterface).map((block, i) => {
        if (block.type === "arabic") return <p key={i} lang="ar" dir="rtl" className={styles.arabicBlock}>{block.text}</p>;
        if (block.type === "head") return <p key={i} className={styles.head}>{inline(block.text)}</p>;
        if (block.type === "ul") return <ul key={i}>{block.items.map((item, k) => <li key={k}>{inline(item)}</li>)}</ul>;
        if (block.type === "ol") return <ol key={i} start={block.start}>{block.items.map((item, k) => <li key={k}>{inline(item)}</li>)}</ol>;
        return (
          <p key={i}>
            {block.lines.map((line, k) => (
              <Fragment key={k}>
                {k > 0 && <br />}
                {inline(line)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
