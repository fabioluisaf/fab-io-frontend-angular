import { addDays, isoDate, parseIsoDate } from './iso-date';

const FIXED_HOLIDAYS = [
  '01-01',
  '04-21',
  '05-01',
  '09-07',
  '10-12',
  '11-02',
  '11-15',
  '11-20',
  '12-25',
];
const DAYS_FROM_EASTER = [-48, -47, -2, 60];

export function nextBusinessDay(date: string): string {
  let day = date;
  while (!isBusinessDay(day)) {
    day = addDays(day, 1);
  }
  return day;
}

export function isBusinessDay(date: string): boolean {
  const weekday = parseIsoDate(date).getDay();
  return weekday !== 0 && weekday !== 6 && !isHoliday(date);
}

function isHoliday(date: string): boolean {
  if (FIXED_HOLIDAYS.includes(date.slice(5))) {
    return true;
  }
  const easter = easterOf(Number(date.slice(0, 4)));
  return DAYS_FROM_EASTER.some((days) => addDays(easter, days) === date);
}

function easterOf(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return isoDate(new Date(year, month - 1, day));
}
