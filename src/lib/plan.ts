const PAGES = 604;

/** Pages to read next for a plan that finishes the mushaf in `days` sittings. */
export function planPortion(days: number, completed: number) {
  const start = Math.floor((PAGES * completed) / days) + 1;
  const end = Math.max(start, Math.floor((PAGES * (completed + 1)) / days));
  return { from: Math.min(start, PAGES), to: Math.min(end, PAGES), complete: completed >= days };
}
