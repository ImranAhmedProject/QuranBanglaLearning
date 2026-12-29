// Splits the streamed answer from the follow-up questions the model appends after a marker.
const MARKER = /\*{0,2}\[\[\s*FOLLOW[-_ ]?UPS?\s*\]\]\*{0,2}:?/i;
/** A tail that could be the beginning of the marker and must not be shown yet. */
const PARTIAL = /(\*{1,2}|\*{0,2}\[(\[[\sA-Za-z_-]{0,16}\]?)?)$/;

export function parseSuggestions(block: string): string[] {
  return block
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|[0-9০-৯٠-٩]+[.)।])\s*/, "").replace(/\*\*/g, "").trim())
    .filter((line) => line.length >= 4 && line.length <= 160 && !MARKER.test(line))
    .slice(0, 3);
}

export function createFollowUpSplitter() {
  let pending = "";
  let tail: string | null = null;
  return {
    /** Returns the part of the answer that is safe to show now. */
    push(chunk: string): string {
      if (tail !== null) {
        tail += chunk;
        return "";
      }
      pending += chunk;
      const marker = MARKER.exec(pending);
      if (marker) {
        const visible = pending.slice(0, marker.index);
        tail = pending.slice(marker.index + marker[0].length);
        pending = "";
        return visible;
      }
      const held = PARTIAL.exec(pending)?.[0].length ?? 0;
      const visible = pending.slice(0, pending.length - held);
      pending = pending.slice(pending.length - held);
      return visible;
    },
    finish: () => ({ rest: tail === null ? pending : "", suggestions: parseSuggestions(tail ?? "") }),
  };
}
