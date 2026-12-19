import { formatDate } from '@angular/common';
import { Expense } from '../expenses/expense';
import { formatMonthTitle } from '../expenses/timeline';
import { Institution } from '../payment-methods/institution';
import { paymentColorOf, PaymentType } from '../payment-methods/payment-type';
import { PlanEntry } from '../planning/plan';
import { addDays, addMonths, dayInMonth, lastDayOfMonth, parseIsoDate } from '../shared/iso-date';

export type CalendarView = 'year' | 'month' | 'week' | 'day';

export type CalendarEntryState = 'realized' | 'planned' | 'late';

export interface CalendarEntry {
  key: string;
  date: string;
  name: string;
  amount: number;
  estimated: boolean;
  state: CalendarEntryState;
  institutionColor: string | null;
  paymentColor: string;
}

export interface CalendarDay {
  date: string;
  startsMonth: boolean;
  entries: CalendarEntry[];
  total: number;
  estimated: boolean;
}

export interface CalendarMonth {
  month: string;
  firstColumn: number;
  weeks: number;
  days: CalendarDay[];
}

export interface CalendarWeek {
  start: string;
  days: CalendarDay[];
}

export interface CalendarYear {
  year: string;
  months: CalendarMonth[];
}

export interface CalendarTotal {
  realized: number;
  total: number;
  estimated: boolean;
}

const DAYS_IN_WEEK = 7;
const MIDDLE_OF_WEEK = 3;

export function calendarEntries(
  realized: readonly Expense[],
  planned: readonly PlanEntry[],
  today: string,
): CalendarEntry[] {
  return [
    ...realized.flatMap((expense): CalendarEntry[] =>
      expense.date === null
        ? []
        : [
            {
              key: expense.id,
              date: expense.date,
              name: expense.name,
              amount: expense.installment?.purchaseAmount ?? expense.amount,
              estimated: false,
              state: 'realized',
              ...entryColors(expense),
            },
          ],
    ),
    ...planned.flatMap((entry): CalendarEntry[] => {
      const source = entry.kind === 'expense' ? entry.expense : entry.occurrence.recurring;
      return entry.date === null
        ? []
        : [
            {
              key: entry.key,
              date: entry.date,
              name: source.name,
              amount: entry.amount,
              estimated: entry.estimated,
              state: entry.date < today ? 'late' : 'planned',
              ...entryColors(source),
            },
          ];
    }),
  ];
}

export function calendarMonths(
  from: string,
  to: string,
  entries: readonly CalendarEntry[],
): CalendarMonth[] {
  const byDate = groupByDate(entries);
  const months: CalendarMonth[] = [];
  for (let month = from; month <= to; month = addMonths(month, 1)) {
    const lastDay = Number(lastDayOfMonth(month).slice(8));
    const emptyDays = parseIsoDate(month).getDay();
    months.push({
      month,
      firstColumn: emptyDays + 1,
      weeks: Math.ceil((emptyDays + lastDay) / DAYS_IN_WEEK),
      days: Array.from({ length: lastDay }, (_, index) => {
        const date = dayInMonth(month, index + 1);
        return calendarDay(date, byDate.get(date) ?? []);
      }),
    });
  }
  return months;
}

export function calendarWeeks(
  from: string,
  to: string,
  entries: readonly CalendarEntry[],
): CalendarWeek[] {
  const byDate = groupByDate(entries);
  const last = lastDayOfMonth(to);
  const weeks: CalendarWeek[] = [];
  for (let start = weekStart(`${from}-01`); start <= last; start = addDays(start, DAYS_IN_WEEK)) {
    weeks.push({
      start,
      days: Array.from({ length: DAYS_IN_WEEK }, (_, index) => {
        const date = addDays(start, index);
        return calendarDay(date, byDate.get(date) ?? []);
      }),
    });
  }
  return weeks;
}

export function calendarYears(months: readonly CalendarMonth[]): CalendarYear[] {
  const years: CalendarYear[] = [];
  for (const month of months) {
    const year = month.month.slice(0, 4);
    if (years.at(-1)?.year !== year) {
      years.push({ year, months: [] });
    }
    years.at(-1)!.months.push(month);
  }
  return years;
}

export function weekStart(date: string): string {
  return addDays(date, -parseIsoDate(date).getDay());
}

export function periodOf(view: CalendarView, date: string): string {
  switch (view) {
    case 'year':
      return date.slice(0, 4);
    case 'month':
      return date.slice(0, 7);
    case 'week':
      return weekStart(date);
    case 'day':
      return date;
  }
}

export function firstDateOf(view: CalendarView, period: string): string {
  switch (view) {
    case 'year':
      return `${period}-01-01`;
    case 'month':
      return `${period}-01`;
    default:
      return period;
  }
}

export function periodTitle(view: CalendarView, period: string, locale: string): string {
  switch (view) {
    case 'year':
      return period;
    case 'month':
      return formatMonthTitle(period, locale);
    case 'week':
      return weekTitle(period, locale);
    case 'day': {
      const title = formatDate(parseIsoDate(period), "EEEE, d 'de' MMMM 'de' y", locale);
      return title.charAt(0).toUpperCase() + title.slice(1);
    }
  }
}

export function totalPeriod(view: CalendarView, period: string): string {
  if (view === 'week') {
    return addDays(period, MIDDLE_OF_WEEK).slice(0, 7);
  }
  return view === 'year' ? period : period.slice(0, 7);
}

export function calendarTotal(entries: readonly CalendarEntry[], month: string): CalendarTotal {
  const total: CalendarTotal = { realized: 0, total: 0, estimated: false };
  for (const { date, amount, state, estimated } of entries) {
    if (date.startsWith(month)) {
      total.total += amount;
      total.realized += state === 'realized' ? amount : 0;
      total.estimated ||= estimated;
    }
  }
  return total;
}

function weekTitle(start: string, locale: string): string {
  const end = addDays(start, DAYS_IN_WEEK - 1);
  const endTitle = formatDate(parseIsoDate(end), "d 'de' MMMM 'de' y", locale);
  let startFormat = 'd';
  if (start.slice(0, 4) !== end.slice(0, 4)) {
    startFormat = "d 'de' MMMM 'de' y";
  } else if (start.slice(0, 7) !== end.slice(0, 7)) {
    startFormat = "d 'de' MMMM";
  }
  return `${formatDate(parseIsoDate(start), startFormat, locale)} a ${endTitle}`;
}

function groupByDate(entries: readonly CalendarEntry[]): Map<string, CalendarEntry[]> {
  const byDate = new Map<string, CalendarEntry[]>();
  for (const entry of entries) {
    const sameDay = byDate.get(entry.date);
    if (sameDay) {
      sameDay.push(entry);
    } else {
      byDate.set(entry.date, [entry]);
    }
  }
  return byDate;
}

function calendarDay(date: string, entries: CalendarEntry[]): CalendarDay {
  return {
    date,
    startsMonth: date.endsWith('-01'),
    entries: [...entries].sort((a, b) => b.amount - a.amount),
    total: entries.reduce((sum, { amount }) => sum + amount, 0),
    estimated: entries.some(({ estimated }) => estimated),
  };
}

function entryColors({
  institution,
  paymentType,
}: {
  institution: Institution;
  paymentType: PaymentType;
}): Pick<CalendarEntry, 'institutionColor' | 'paymentColor'> {
  return { institutionColor: institution.color, paymentColor: paymentColorOf(paymentType) };
}
