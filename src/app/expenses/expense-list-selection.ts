import { computed, Injectable, signal } from '@angular/core';
import { Expense } from './expense';

export function listedAmount({ amount, installment }: Expense): number {
  return installment?.purchaseAmount ?? amount;
}

@Injectable()
export class ExpenseListSelection {
  private readonly amounts = signal<ReadonlyMap<string, number>>(new Map());

  readonly count = computed(() => this.amounts().size);
  readonly active = computed(() => this.count() > 0);
  readonly total = computed(() =>
    [...this.amounts().values()].reduce((sum, amount) => sum + amount, 0),
  );

  has(id: string): boolean {
    return this.amounts().has(id);
  }

  set(expense: Expense, selected: boolean, amount = listedAmount(expense)): void {
    const next = new Map(this.amounts());
    if (selected) {
      next.set(expense.id, amount);
    } else {
      next.delete(expense.id);
    }
    this.amounts.set(next);
  }

  toggle(expense: Expense, amount = listedAmount(expense)): void {
    this.set(expense, !this.has(expense.id), amount);
  }

  retain(ids: ReadonlySet<string>): void {
    const kept = new Map([...this.amounts()].filter(([id]) => ids.has(id)));
    if (kept.size !== this.count()) {
      this.amounts.set(kept);
    }
  }

  clear(): void {
    if (this.active()) {
      this.amounts.set(new Map());
    }
  }
}
