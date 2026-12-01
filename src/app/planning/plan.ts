import { Expense } from '../expenses/expense';
import { referenceDate } from '../expenses/group-by-day';
import { UNDATED_PERIOD_KEY } from '../expenses/timeline';
import { PendingOccurrence, Recurring, yearlyCost } from '../recurring/recurring';

interface PlanEntryBase {
  key: string;
  date: string | null;
  reference: string;
  amount: number;
  estimated: boolean;
}

export type PlanEntry =
  | (PlanEntryBase & { kind: 'expense'; expense: Expense })
  | (PlanEntryBase & { kind: 'occurrence'; occurrence: PendingOccurrence });

export interface PlanDay {
  key: string;
  date: string | null;
  month: string;
  startsMonth: boolean;
  entries: PlanEntry[];
}

export interface PlanMonth {
  month: string;
  offset: number;
  total: number;
  estimated: boolean;
}

export interface PlanGroup {
  name: string | null;
  recurring: Recurring[];
  expenses: Expense[];
  monthly: number;
  once: number;
  estimated: boolean;
}

function plannedAmount({ amount, installment }: Expense): number {
  return installment?.purchaseAmount ?? amount;
}

function sumAmounts(expenses: readonly Expense[]): number {
  return expenses.reduce((sum, expense) => sum + plannedAmount(expense), 0);
}

function entryName(entry: PlanEntry): string {
  return entry.kind === 'expense' ? entry.expense.name : entry.occurrence.recurring.name;
}

function byDate(a: PlanEntry, b: PlanEntry): number {
  return (
    a.reference.slice(0, 7).localeCompare(b.reference.slice(0, 7)) ||
    Number(a.date === null) - Number(b.date === null) ||
    a.reference.localeCompare(b.reference) ||
    entryName(a).localeCompare(entryName(b), 'pt-BR')
  );
}

export function planEntries(
  expenses: readonly Expense[],
  occurrences: readonly PendingOccurrence[],
): PlanEntry[] {
  return [
    ...expenses.map((expense): PlanEntry => ({
      kind: 'expense',
      key: expense.id,
      date: expense.date,
      reference: referenceDate(expense) ?? '',
      amount: plannedAmount(expense),
      estimated: false,
      expense,
    })),
    ...occurrences.map((occurrence): PlanEntry => ({
      kind: 'occurrence',
      key: `${occurrence.recurring.id}-${occurrence.date}`,
      date: occurrence.date,
      reference: occurrence.date,
      amount: occurrence.recurring.amount,
      estimated: occurrence.recurring.estimated,
      occurrence,
    })),
  ].sort(byDate);
}

export function planDays(entries: readonly PlanEntry[]): PlanDay[] {
  const days: PlanDay[] = [];
  for (const entry of entries) {
    const month = entry.reference.slice(0, 7);
    const key = entry.date ?? `${month}-${UNDATED_PERIOD_KEY}`;
    const current = days.at(-1);
    if (current?.key === key) {
      current.entries.push(entry);
    } else {
      const startsMonth = month !== current?.month;
      days.push({ key, date: entry.date, month, startsMonth, entries: [entry] });
    }
  }
  return days;
}

export function planMonths(entries: readonly PlanEntry[]): PlanMonth[] {
  const months: PlanMonth[] = [];
  entries.forEach(({ reference, amount, estimated }, offset) => {
    const key = reference.slice(0, 7);
    let month = months.at(-1);
    if (month?.month !== key) {
      month = { month: key, offset, total: 0, estimated: false };
      months.push(month);
    }
    month.total += amount;
    month.estimated ||= estimated;
  });
  return months;
}

export function totalUntil(entries: readonly PlanEntry[], date: string): number {
  return entries
    .filter(({ reference }) => reference <= date)
    .reduce((sum, { amount }) => sum + amount, 0);
}

export function groupNames(items: readonly { group: string | null }[]): string[] {
  const names = items.flatMap(({ group }) => (group ? [group] : []));
  return [...new Set(names)].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
}

export function planGroups(
  recurring: readonly Recurring[],
  expenses: readonly Expense[],
): PlanGroup[] {
  return [...groupNames([...recurring, ...expenses]), null]
    .map((name) => {
      const groupRecurring = recurring.filter(({ group }) => group === name);
      const groupExpenses = expenses.filter(({ group }) => group === name);
      return {
        name,
        recurring: groupRecurring,
        expenses: groupExpenses,
        monthly: yearlyCost(groupRecurring) / 12,
        once: sumAmounts(groupExpenses),
        estimated: groupRecurring.some(({ estimated }) => estimated),
      };
    })
    .filter((group) => group.recurring.length + group.expenses.length > 0);
}
