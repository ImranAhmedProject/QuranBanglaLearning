const MIN_SECONDS = 60;

export const dateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const shift = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export function currentStreak(activity: Record<string, number>, today = new Date()): number {
  const active = (d: Date) => (activity[dateKey(d)] ?? 0) >= MIN_SECONDS;
  let day = active(today) ? today : shift(today, -1); // today is still in progress
  let count = 0;
  while (active(day)) { count += 1; day = shift(day, -1); }
  return count;
}

export function bestStreak(activity: Record<string, number>): number {
  const days = Object.keys(activity).filter((k) => activity[k] >= MIN_SECONDS).sort();
  let best = 0, run = 0, previous = "";
  for (const key of days) {
    const [y, m, d] = key.split("-").map(Number);
    run = dateKey(new Date(y, m - 1, d - 1)) === previous ? run + 1 : 1;
    best = Math.max(best, run);
    previous = key;
  }
  return best;
}

export const lastDays = (activity: Record<string, number>, count: number, today = new Date()) =>
  Array.from({ length: count }, (_, i) => {
    const date = shift(today, i - count + 1);
    return { date, minutes: Math.round((activity[dateKey(date)] ?? 0) / 60) };
  });

export function completedSurahs(read: Record<string, 1>, surahs: { n: number; count: number }[]): number[] {
  const totals: Record<string, number> = {};
  for (const key of Object.keys(read)) {
    const s = key.split(":")[0];
    totals[s] = (totals[s] ?? 0) + 1;
  }
  return surahs.filter((s) => (totals[s.n] ?? 0) >= s.count).map((s) => s.n);
}
