import { Institution } from '../payment-methods/institution';
import { PaymentType } from '../payment-methods/payment-type';

export type Frequency = 'SEMANAL' | 'MENSAL' | 'ANUAL';

export interface NewRecurring {
  name: string;
  amount: number;
  estimated: boolean;
  category: string;
  paymentMethodId: string;
  description: string | null;
  frequency: Frequency;
  interval: number;
  start: string;
  end: string | null;
  automatic: boolean;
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
}

export interface PendingOccurrence {
  recurring: Recurring;
  date: string;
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

export const FREQUENCY_LABELS: Readonly<Record<Frequency, string>> = {
  SEMANAL: 'Semanal',
  MENSAL: 'Mensal',
  ANUAL: 'Anual',
};

export const FREQUENCY_GROUP_LABELS: Readonly<Record<Frequency, string>> = {
  SEMANAL: 'Semanais',
  MENSAL: 'Mensais',
  ANUAL: 'Anuais',
};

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

export function yearlyCost(recurring: readonly Recurring[]): number {
  return recurring
    .filter(({ nextDate }) => nextDate !== null)
    .reduce(
      (sum, { amount, frequency, interval }) => sum + (amount * TIMES_A_YEAR[frequency]) / interval,
      0,
    );
}

export function joinPending(
  recurring: readonly Recurring[],
  pending: readonly PendingDate[],
): PendingOccurrence[] {
  const byId = new Map(recurring.map((item) => [item.id, item]));
  return pending.flatMap(({ recurringId, date }) => {
    const item = byId.get(recurringId);
    return item ? [{ recurring: item, date }] : [];
  });
}

export function needsAttention({ recurring, date }: PendingOccurrence, today: string): boolean {
  return date < today || (date === today && !recurring.automatic);
}
