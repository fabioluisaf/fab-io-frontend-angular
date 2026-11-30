import { Expense, totalAmount } from './expense';
import { groupByDay } from './group-by-day';
import { matchesText } from '../shared/text-search';

export interface EntryFilter {
  name: string;
  categories: readonly string[];
}

export interface ExpenseGroup {
  key: string;
  date: string | null;
  expenses: Expense[];
}

export interface ExpenseSection {
  key: string;
  title: string;
  count: number;
  total: number;
  groups: ExpenseGroup[];
}

export interface EntryTotals {
  count: number;
  realized: number;
  planned: number;
}

export const NO_ENTRY_FILTER: EntryFilter = { name: '', categories: [] };

export function isFiltering(filter: EntryFilter): boolean {
  return filter.name.trim() !== '' || filter.categories.length > 0;
}

export function filterEntries(expenses: readonly Expense[], filter: EntryFilter): Expense[] {
  return expenses.filter(
    (expense) =>
      matchesText(expense.name, filter.name) &&
      (filter.categories.length === 0 || filter.categories.includes(expense.category)),
  );
}

function byName(a: Expense, b: Expense): number {
  return a.name.localeCompare(b.name, 'pt-BR');
}

function newestFirst(a: Expense, b: Expense): number {
  return (b.date ?? '').localeCompare(a.date ?? '') || byName(a, b);
}

function oldestFirst(a: Expense, b: Expense): number {
  return (a.date ?? '').localeCompare(b.date ?? '') || byName(a, b);
}

function toSection(
  key: string,
  title: string,
  expenses: readonly Expense[],
  groups: ExpenseGroup[],
): ExpenseSection[] {
  return expenses.length > 0
    ? [{ key, title, count: expenses.length, total: totalAmount(expenses), groups }]
    : [];
}

export function expenseSection(key: string, title: string, expenses: Expense[]): ExpenseSection[] {
  return toSection(key, title, expenses, [{ key, date: null, expenses }]);
}

function datedSection(key: string, title: string, expenses: Expense[]): ExpenseSection[] {
  return toSection(key, title, expenses, groupByDay(expenses));
}

export function expenseSections(expenses: readonly Expense[]): ExpenseSection[] {
  const single = expenses.filter(({ installment }) => installment === null);
  const planned = single.filter(({ realized }) => !realized);
  return [
    ...expenseSection(
      'installments',
      'Parcelas',
      expenses.filter(({ installment }) => installment !== null).sort(newestFirst),
    ),
    ...expenseSection(
      'undated',
      'Planejados sem data',
      planned.filter(({ date }) => !date).sort(byName),
    ),
    ...datedSection(
      'plannedDays',
      'Planejados com data',
      planned.filter(({ date }) => !!date).sort(oldestFirst),
    ),
    ...datedSection(
      'realizedDays',
      'Realizados',
      single.filter(({ realized }) => realized).sort(newestFirst),
    ),
  ];
}

export function entryTotals(expenses: readonly Expense[]): EntryTotals {
  return expenses.reduce<EntryTotals>(
    (totals, { amount, realized }) => ({
      count: totals.count + 1,
      realized: totals.realized + (realized ? amount : 0),
      planned: totals.planned + amount,
    }),
    { count: 0, realized: 0, planned: 0 },
  );
}

export function categoriesOf(expenses: readonly Expense[]): string[] {
  return [...new Set(expenses.map(({ category }) => category))].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  );
}
