import { Institution } from '../payment-methods/institution';
import { PaymentType } from '../payment-methods/payment-type';
import { addDays, parseIsoDate } from '../shared/iso-date';

export type Frequency = 'SEMANAL' | 'MENSAL' | 'ANUAL';
export type Repetition = Frequency | 'UMA_VEZ';
export type Weekday = 'SEGUNDA' | 'TERCA' | 'QUARTA' | 'QUINTA' | 'SEXTA' | 'SABADO' | 'DOMINGO';

export interface NewRecurring {
  name: string;
  amount: number;
  estimated: boolean;
  category: string;
  paymentMethodId: string;
  description: string | null;
  frequency: Frequency;
  interval: number;
  weekdays: readonly Weekday[];
  start: string;
  end: string | null;
  automatic: boolean;
  group: string | null;
}

export interface PriceIncrease {
  previous: number;
  current: number;
  date: string;
}

export interface Recurring extends NewRecurring {
  id: string;
  paymentType: PaymentType;
  institution: Institution;
  nextDate: string | null;
  pending: number;
  increase: PriceIncrease | null;
}

export interface PendingDate {
  recurringId: string;
  date: string;
  automatic: boolean;
}

export interface PendingOccurrence {
  recurring: Recurring;
  date: string;
  automatic: boolean;
}

export interface ResolvedOccurrence {
  date: string;
  expenseId: string | null;
  amount: number | null;
  automatic: boolean;
}

export interface RecurringSuggestion {
  name: string;
  amount: number;
  estimated: boolean;
  category: string;
  paymentMethodId: string;
  frequency: Frequency;
  nextDate: string;
  times: number;
}

export const FREQUENCIES: readonly Frequency[] = ['SEMANAL', 'MENSAL', 'ANUAL'];

export const REPETITION_LABELS: Readonly<Record<Repetition, string>> = {
  UMA_VEZ: 'Uma vez',
  SEMANAL: 'Semanal',
  MENSAL: 'Mensal',
  ANUAL: 'Anual',
};

export const WEEKDAYS: readonly { value: Weekday; short: string; label: string }[] = [
  { value: 'SEGUNDA', short: 'Seg', label: 'Segunda-feira' },
  { value: 'TERCA', short: 'Ter', label: 'Terça-feira' },
  { value: 'QUARTA', short: 'Qua', label: 'Quarta-feira' },
  { value: 'QUINTA', short: 'Qui', label: 'Quinta-feira' },
  { value: 'SEXTA', short: 'Sex', label: 'Sexta-feira' },
  { value: 'SABADO', short: 'Sáb', label: 'Sábado' },
  { value: 'DOMINGO', short: 'Dom', label: 'Domingo' },
];

const EVERY: Readonly<Record<Frequency, { one: string; many: string }>> = {
  SEMANAL: { one: 'Toda semana', many: 'semanas' },
  MENSAL: { one: 'Todo mês', many: 'meses' },
  ANUAL: { one: 'Todo ano', many: 'anos' },
};

const TIMES_A_YEAR: Readonly<Record<Frequency, number>> = { SEMANAL: 52, MENSAL: 12, ANUAL: 1 };

export function describeFrequency(frequency: Frequency, interval: number): string {
  const { one, many } = EVERY[frequency];
  return interval === 1 ? one : `A cada ${interval} ${many}`;
}

function weekdayIndex(date: string): number {
  return (parseIsoDate(date).getDay() + 6) % 7;
}

export function weekdayOf(date: string): Weekday {
  return WEEKDAYS[weekdayIndex(date)].value;
}

export function sortWeekdays(weekdays: readonly Weekday[]): Weekday[] {
  return WEEKDAYS.map(({ value }) => value).filter((value) => weekdays.includes(value));
}

export function firstWeeklyDate(
  start: string,
  interval: number,
  weekdays: readonly Weekday[],
): string {
  const startIndex = weekdayIndex(start);
  const indexes = sortWeekdays(weekdays).map((day) =>
    WEEKDAYS.findIndex(({ value }) => value === day),
  );
  const sameWeek = indexes.find((index) => index >= startIndex);
  return sameWeek === undefined
    ? addDays(start, interval * 7 + (indexes[0] ?? startIndex) - startIndex)
    : addDays(start, sameWeek - startIndex);
}

export function describeSchedule({
  frequency,
  interval,
  weekdays,
}: Pick<NewRecurring, 'frequency' | 'interval' | 'weekdays'>): string {
  const text = describeFrequency(frequency, interval);
  if (weekdays.length === 0) {
    return text;
  }
  const shorts = WEEKDAYS.filter(({ value }) => weekdays.includes(value)).map(({ short }) =>
    short.toLowerCase(),
  );
  const businessDays = shorts.join() === 'seg,ter,qua,qui,sex';
  return `${text} · ${businessDays ? 'seg a sex' : shorts.join(', ')}`;
}

export function isFinished({ nextDate }: Recurring): boolean {
  return nextDate === null;
}

export function yearlyCost(recurring: readonly Recurring[]): number {
  return recurring
    .filter((item) => !isFinished(item))
    .reduce(
      (sum, { amount, frequency, interval, weekdays }) =>
        sum + (amount * TIMES_A_YEAR[frequency] * Math.max(1, weekdays.length)) / interval,
      0,
    );
}

export function joinPending(
  recurring: readonly Recurring[],
  pending: readonly PendingDate[],
): PendingOccurrence[] {
  const byId = new Map(recurring.map((item) => [item.id, item]));
  return pending.flatMap(({ recurringId, date, automatic }) => {
    const item = byId.get(recurringId);
    return item ? [{ recurring: item, date, automatic }] : [];
  });
}

export function occurrenceKey({ recurring, date }: PendingOccurrence): string {
  return `${recurring.id}-${date}`;
}

export function groupOccurrencesByDate(
  occurrences: readonly PendingOccurrence[],
): { date: string; occurrences: PendingOccurrence[] }[] {
  const groups: { date: string; occurrences: PendingOccurrence[] }[] = [];
  for (const occurrence of occurrences) {
    const current = groups.at(-1);
    if (current?.date === occurrence.date) {
      current.occurrences.push(occurrence);
    } else {
      groups.push({ date: occurrence.date, occurrences: [occurrence] });
    }
  }
  return groups;
}

export function needsAttention({ date, automatic }: PendingOccurrence, today: string): boolean {
  return date < today || (date === today && !automatic);
}
