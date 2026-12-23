import { Institution } from '../payment-methods/institution';
import { PaymentType } from '../payment-methods/payment-type';

export type ExpenseKind = 'realized' | 'planned';

export interface Installment {
  number: number;
  count: number;
  purchaseId: string;
  purchaseAmount: number;
}

export interface InstallmentPart {
  number: number;
  amount: number;
  invoiceDueDate: string | null;
}

export interface Expense {
  id: string;
  date: string | null;
  name: string;
  amount: number;
  category: string;
  description: string | null;
  realized: boolean;
  paymentType: PaymentType;
  institution: Institution;
  installment: Installment | null;
  invoiceDueDate: string | null;
  plannedMonth: string | null;
  recurring: boolean;
}

export function totalAmount(expenses: readonly Pick<Expense, 'amount'>[]): number {
  return expenses.reduce((sum, { amount }) => sum + amount, 0);
}

export interface TotalLine {
  id: string;
  label: string;
  realized: number;
  planned: number;
}

export interface PaymentTotalLine extends TotalLine {
  paymentType: PaymentType;
  institution: Institution;
}

export interface MonthTotals {
  realized: number;
  planned: number;
  byPayment: PaymentTotalLine[];
  byCategory: TotalLine[];
}

export type ExpenseFilter =
  | { kind: 'payment'; id: string; label: string; institution: Institution }
  | { kind: 'category'; id: string; label: string }
  | { kind: 'name'; id: string; label: string };

export function nameFilter(query: string): ExpenseFilter {
  const id = query.trim();
  return { kind: 'name', id, label: `“${id}”` };
}

export interface FilteredTotals {
  realized: number;
  planned: number;
}

export function filterKey(filter: ExpenseFilter): string {
  return `${filter.kind}:${filter.id}`;
}

export interface NewExpense {
  name: string;
  amount: number;
  category: string;
  paymentMethodId: string;
  date: string | null;
  description: string | null;
  realized: boolean;
  installments: number;
  invoicePeriod: string | null;
  plannedMonth?: string | null;
  installmentAmounts?: number[] | null;
  group: string | null;
}

export interface ExpensePeriod {
  year: number | null;
  month: number | null;
  count: number;
}
