import { Injectable, signal } from '@angular/core';
import { Expense } from '../expenses/expense';
import { Recurring, RecurringSuggestion } from '../recurring/recurring';

export type EditRequest =
  | { kind: 'new-expense'; date: string | null }
  | { kind: 'expense'; expense: Expense }
  | { kind: 'copy-expense'; expense: Expense }
  | { kind: 'recurring'; recurring: Recurring }
  | { kind: 'copy-recurring'; recurring: Recurring }
  | { kind: 'new-recurring'; suggestion: RecurringSuggestion | null; date: string | null };

@Injectable({ providedIn: 'root' })
export class EditRequests {
  private readonly pending = signal<EditRequest | null>(null);

  readonly request = this.pending.asReadonly();

  newExpense(date: string | null = null): void {
    this.pending.set({ kind: 'new-expense', date });
  }

  editExpense(expense: Expense): void {
    this.pending.set({ kind: 'expense', expense });
  }

  copyExpense(expense: Expense): void {
    this.pending.set({ kind: 'copy-expense', expense });
  }

  editRecurring(recurring: Recurring): void {
    this.pending.set({ kind: 'recurring', recurring });
  }

  copyRecurring(recurring: Recurring): void {
    this.pending.set({ kind: 'copy-recurring', recurring });
  }

  newRecurring(suggestion: RecurringSuggestion | null = null, date: string | null = null): void {
    this.pending.set({ kind: 'new-recurring', suggestion, date });
  }

  consume(): void {
    this.pending.set(null);
  }
}
