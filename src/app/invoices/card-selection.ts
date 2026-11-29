import { computed, linkedSignal, Signal, WritableSignal } from '@angular/core';
import { isCreditCard, mostUsedFirst, PaymentMethod } from '../payment-methods/payment-method';
import { SelectorOption } from '../shared/segmented-selector/segmented-selector';

export interface CardSelection {
  readonly cards: Signal<PaymentMethod[]>;
  readonly options: Signal<SelectorOption[]>;
  readonly cardId: WritableSignal<string | null>;
  readonly card: Signal<PaymentMethod | null>;
}

export function cardSelection(methods: () => readonly PaymentMethod[]): CardSelection {
  const cards = computed(() => mostUsedFirst(methods().filter(isCreditCard)));
  const cardId = linkedSignal<PaymentMethod[], string | null>({
    source: cards,
    computation: (available, previous) =>
      available.find(({ id }) => id === previous?.value)?.id ?? available[0]?.id ?? null,
  });
  return {
    cards,
    options: computed(() => cards().map(({ id, name }) => ({ value: id, label: name }))),
    cardId,
    card: computed(() => cards().find(({ id }) => id === cardId()) ?? null),
  };
}
