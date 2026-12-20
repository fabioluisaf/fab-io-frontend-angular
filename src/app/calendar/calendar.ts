import { formatDate } from '@angular/common';
import { Expense } from '../expenses/expense';
import { formatMonthTitle } from '../expenses/timeline';
import { Institution } from '../payment-methods/institution';
import { PAYMENT_TYPE_LABELS, paymentColorOf, PaymentType } from '../payment-methods/payment-type';
import { PlanEntry } from '../planning/plan';
import { addDays, addMonths, dayInMonth, lastDayOfMonth, parseIsoDate } from '../shared/iso-date';

export type CalendarView = 'year' | 'month' | 'week' | 'day';

export type CalendarEntryState = 'realized' | 'planned' | 'today' | 'late';

export interface CalendarEntry {
  key: string;
  date: string;
  name: string;
  amount: number;
  estimated: boolean;
  state: CalendarEntryState;
  category: string;
  institutionName: string;
  paymentLabel: string;
  institutionColor: string | null;
  paymentColor: string;
}

export interface CalendarDay {
  date: string;
  weekday: string;
  startsMonth: boolean;
  entries: CalendarEntry[];
  realized: number;
  total: number;
  estimated: boolean;
}

export interface CalendarMonth {
  month: string;
  firstColumn: number;
  weeks: number;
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

export const DAYS_IN_WEEK = 7;
export const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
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
              ...entryOrigin(expense),
            },
          ],
    ),
    ...planned.flatMap((entry): CalendarEntry[] =>
      entry.date === null ? [] : [plannedEntry(entry, entry.date, plannedState(entry.date, today))],
    ),
  ];
}

export type UndatedEntries = ReadonlyMap<string, readonly CalendarEntry[]>;

export function undatedEntries(planned: readonly PlanEntry[]): UndatedEntries {
  const byMonth = new Map<string, CalendarEntry[]>();
  for (const entry of planned) {
    const month = entry.reference.slice(0, 7);
    if (entry.date === null && month) {
      byMonth.set(month, [...(byMonth.get(month) ?? []), plannedEntry(entry, '', 'planned')]);
    }
  }
  for (const entries of byMonth.values()) {
    entries.sort((a, b) => b.amount - a.amount);
  }
  return byMonth;
}

export function calendarMonths(
  from: string,
  to: string,
  entries: readonly CalendarEntry[],
): CalendarMonth[] {
  const byDate = entriesByDate(entries);
  const months: CalendarMonth[] = [];
  for (let month = from; month <= to; month = addMonths(month, 1)) {
    months.push(calendarMonth(month, byDate));
  }
  return months;
}

export function calendarMonth(
  month: string,
  byDate: ReadonlyMap<string, CalendarEntry[]>,
): CalendarMonth {
  const lastDay = Number(lastDayOfMonth(month).slice(8));
  const emptyDays = parseIsoDate(month).getDay();
  return {
    month,
    firstColumn: emptyDays + 1,
    weeks: Math.ceil((emptyDays + lastDay) / DAYS_IN_WEEK),
    days: Array.from({ length: lastDay }, (_, index) => {
      const date = dayInMonth(month, index + 1);
      return calendarDay(date, byDate.get(date) ?? []);
    }),
  };
}

export function calendarWeek(
  start: string,
  byDate: ReadonlyMap<string, CalendarEntry[]>,
): CalendarDay[] {
  return Array.from({ length: DAYS_IN_WEEK }, (_, index) => {
    const date = addDays(start, index);
    return calendarDay(date, byDate.get(date) ?? []);
  });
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

export function daysTotal(
  days: readonly CalendarDay[],
  undated: readonly CalendarEntry[] = [],
): CalendarTotal {
  return {
    realized: days.reduce((sum, { realized }) => sum + realized, 0),
    total:
      days.reduce((sum, { total }) => sum + total, 0) +
      undated.reduce((sum, { amount }) => sum + amount, 0),
    estimated:
      days.some(({ estimated }) => estimated) || undated.some(({ estimated }) => estimated),
  };
}

export function calendarTotal(
  entries: readonly CalendarEntry[],
  period: string,
  undated: UndatedEntries = new Map(),
): CalendarTotal {
  const total: CalendarTotal = { realized: 0, total: 0, estimated: false };
  const periodUndated = [...undated].flatMap(([month, monthEntries]) =>
    month.startsWith(period) ? monthEntries : [],
  );
  for (const { date, amount, state, estimated } of [...entries, ...periodUndated]) {
    if (date === '' || date.startsWith(period)) {
      total.total += amount;
      total.realized += state === 'realized' ? amount : 0;
      total.estimated ||= estimated;
    }
  }
  return total;
}

function weekTitle(start: string, locale: string): string {
  const middle = addDays(start, MIDDLE_OF_WEEK);
  const number = Math.floor((Number(middle.slice(8)) - 1) / DAYS_IN_WEEK) + 1;
  return `${number}ª semana de ${formatDate(parseIsoDate(middle), "MMMM 'de' y", locale)}`;
}

export function entriesByDate(entries: readonly CalendarEntry[]): Map<string, CalendarEntry[]> {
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
    weekday: WEEKDAYS[parseIsoDate(date).getDay()],
    startsMonth: date.endsWith('-01'),
    entries: [...entries].sort(
      (a, b) =>
        Number(a.state !== 'realized') - Number(b.state !== 'realized') || b.amount - a.amount,
    ),
    realized: entries.reduce(
      (sum, { amount, state }) => sum + (state === 'realized' ? amount : 0),
      0,
    ),
    total: entries.reduce((sum, { amount }) => sum + amount, 0),
    estimated: entries.some(({ estimated }) => estimated),
  };
}

function plannedEntry(entry: PlanEntry, date: string, state: CalendarEntryState): CalendarEntry {
  const source = entry.kind === 'expense' ? entry.expense : entry.occurrence.recurring;
  return {
    key: entry.key,
    date,
    name: source.name,
    amount: entry.amount,
    estimated: entry.estimated,
    state,
    ...entryOrigin(source),
  };
}

function plannedState(date: string, today: string): CalendarEntryState {
  if (date === today) {
    return 'today';
  }
  return date < today ? 'late' : 'planned';
}

function entryOrigin({
  category,
  institution,
  paymentType,
}: {
  category: string;
  institution: Institution;
  paymentType: PaymentType;
}): Pick<
  CalendarEntry,
  'category' | 'institutionName' | 'paymentLabel' | 'institutionColor' | 'paymentColor'
> {
  return {
    category,
    institutionName: institution.name,
    paymentLabel: PAYMENT_TYPE_LABELS[paymentType],
    institutionColor: institution.color,
    paymentColor: paymentColorOf(paymentType),
  };
}
