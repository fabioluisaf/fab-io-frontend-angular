const DAY_MS = 86_400_000;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function isoMonth(year: number, month: number): string {
  return `${year}-${pad(month)}`;
}

export function isoDate(date: Date): string {
  return `${isoMonth(date.getFullYear(), date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayIsoDate(): string {
  return isoDate(new Date());
}

export function parseIsoDate(iso: string): Date {
  const [year, month, day = 1] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

export function addMonths(month: string, count: number): string {
  const date = parseIsoDate(month);
  return isoDate(new Date(date.getFullYear(), date.getMonth() + count, 1)).slice(0, 7);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseIsoDate(to).getTime() - parseIsoDate(from).getTime()) / DAY_MS);
}

export function dayInMonth(month: string, day: number): string {
  const last = lastDayOfMonth(month);
  const date = `${month}-${pad(day)}`;
  return date < last ? date : last;
}

export function lastDayOfMonth(month: string): string {
  return addDays(`${addMonths(month, 1)}-01`, -1);
}
