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
