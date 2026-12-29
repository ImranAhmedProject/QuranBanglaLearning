const format = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" });

export function hijriParts(date: Date) {
  const parts = Object.fromEntries(format.formatToParts(date).map((p) => [p.type, p.value]));
  return { day: Number(parts.day), month: Number(parts.month), year: parseInt(parts.year, 10) };
}

export function ramadanStatus(today = new Date()): { inRamadan: boolean; day: number; daysUntil: number } {
  const now = hijriParts(today);
  if (now.month === 9) return { inRamadan: true, day: now.day, daysUntil: 0 };
  for (let i = 1; i <= 400; i++) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i, 12);
    if (hijriParts(date).month === 9) return { inRamadan: false, day: 0, daysUntil: i };
  }
  return { inRamadan: false, day: 0, daysUntil: 0 };
}
