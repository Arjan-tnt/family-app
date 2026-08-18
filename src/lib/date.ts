// Datumhelpers. We werken met lokale kalenderdagen (YYYY-MM-DD) zodat een taak
// telt voor de dag zoals het gezinslid die beleeft, niet UTC.

export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// 0 = zondag ... 6 = zaterdag (komt overeen met schedule_days in de DB)
export function weekdayIndex(d: Date = new Date()): number {
  return d.getDay();
}

const WEEKDAY_LABELS = ["Zo", "Ma", "Di", "Wo", "Do", "Vr", "Za"];

export function weekdayLabel(idx: number): string {
  return WEEKDAY_LABELS[idx] ?? "";
}

export function allWeekdays(): { idx: number; label: string }[] {
  // Weergegeven als ma..zo voor Nederlandse gebruikers
  return [1, 2, 3, 4, 5, 6, 0].map((idx) => ({
    idx,
    label: WEEKDAY_LABELS[idx],
  }));
}

// Telt een taak vandaag mee, gegeven zijn schedule_days?
export function scheduledToday(scheduleDays: number[], d: Date = new Date()): boolean {
  if (!scheduleDays || scheduleDays.length === 0) return true;
  return scheduleDays.includes(weekdayIndex(d));
}
