import { Expense } from '../expenses/expense';
import { ExpenseGroup, expenseSections } from '../expenses/expense-groups';
import { PendingOccurrence } from '../recurring/recurring';

export type ForecastPart = 'realized' | 'installments' | 'planned' | 'recurring';

export const FORECAST_PARTS: readonly { key: ForecastPart; label: string }[] = [
  { key: 'realized', label: 'Realizado' },
  { key: 'installments', label: 'Parcelas' },
  { key: 'planned', label: 'Planejado' },
  { key: 'recurring', label: 'Recorrente' },
];

export interface ForecastEntry {
  key: string;
  amount: number;
  expense: Expense | null;
  occurrence: PendingOccurrence | null;
}

export interface ForecastGroup {
  key: string;
  title: string | null;
  date: string | null;
  entries: ForecastEntry[];
}

export interface ForecastSection {
  count: number;
  groups: ForecastGroup[];
}

const EXPENSE_SECTIONS: Readonly<Record<Exclude<ForecastPart, 'recurring'>, readonly string[]>> = {
  realized: ['realizedDays'],
  installments: ['installments'],
  planned: ['undated', 'plannedDays'],
};

function toExpenseGroup({ key, date, expenses }: ExpenseGroup): ForecastGroup {
  return {
    key,
    title: key === 'undated' ? 'Sem data definida' : null,
    date,
    entries: expenses.map((expense) => ({
      key: expense.id,
      amount: expense.amount,
      expense,
      occurrence: null,
    })),
  };
}

function toSection(groups: ForecastGroup[]): ForecastSection {
  return { groups, count: groups.reduce((sum, { entries }) => sum + entries.length, 0) };
}

function groupOccurrences(occurrences: readonly PendingOccurrence[]): ForecastGroup[] {
  const groups: ForecastGroup[] = [];
  for (const occurrence of occurrences) {
    const { date, recurring } = occurrence;
    const entry: ForecastEntry = {
      key: `${recurring.id}-${date}`,
      amount: recurring.amount,
      expense: null,
      occurrence,
    };
    const current = groups.at(-1);
    if (current?.date === date) {
      current.entries.push(entry);
    } else {
      groups.push({ key: date, title: null, date, entries: [entry] });
    }
  }
  return groups;
}

export function forecastSections(
  expenses: readonly Expense[],
  occurrences: readonly PendingOccurrence[],
): Record<ForecastPart, ForecastSection> {
  const sections = expenseSections(expenses);
  const expenseGroups = (part: keyof typeof EXPENSE_SECTIONS) =>
    toSection(
      EXPENSE_SECTIONS[part].flatMap((key) =>
        (sections.find((section) => section.key === key)?.groups ?? []).map(toExpenseGroup),
      ),
    );
  return {
    realized: expenseGroups('realized'),
    installments: expenseGroups('installments'),
    planned: expenseGroups('planned'),
    recurring: toSection(groupOccurrences(occurrences)),
  };
}
