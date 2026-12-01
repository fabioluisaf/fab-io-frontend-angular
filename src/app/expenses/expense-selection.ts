import { computed, linkedSignal } from '@angular/core';
import { Expense, totalAmount } from './expense';

export function expenseSelection(
  entries: () => readonly Pick<Expense, 'id' | 'amount'>[],
  resetOn: () => unknown,
) {
  const ids = linkedSignal<unknown, ReadonlySet<string>>({
    source: resetOn,
    computation: () => new Set<string>(),
  });
  const selected = computed(() => entries().filter(({ id }) => ids().has(id)));
  return {
    ids,
    count: computed(() => selected().length),
    total: computed(() => totalAmount(selected())),
    clear: () => ids.set(new Set()),
  };
}
