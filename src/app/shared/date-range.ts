import { lastDayOfMonth } from './iso-date';

export interface DateRange {
  readonly start: string;
  readonly end: string;
}

export function monthDates(month: string): DateRange {
  return { start: `${month}-01`, end: lastDayOfMonth(month) };
}

export function orderedRange(first: string, second: string): DateRange {
  return first <= second ? { start: first, end: second } : { start: second, end: first };
}
