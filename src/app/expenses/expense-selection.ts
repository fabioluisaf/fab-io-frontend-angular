import { computed, linkedSignal } from '@angular/core';
import { Expense, totalAmount } from './expense';

export function expenseSelection(expenses: () => readonly Expense[], resetOn: () => unknown) {
  const ids = linkedSignal<unknown, ReadonlySet<string>>({
    source: resetOn,
    computation: () => new Set<string>(),
  });
  const selected = computed(() => expenses().filter(({ id }) => ids().has(id)));
  return {
    ids,
    count: computed(() => selected().length),
    total: computed(() => totalAmount(selected())),
    clear: () => ids.set(new Set()),
  };
}
