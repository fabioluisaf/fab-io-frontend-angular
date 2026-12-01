import { computed, inject, Signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../core/data-changes';
import { PaymentMethod } from '../payment-methods/payment-method';
import { joinPending, PendingOccurrence } from '../recurring/recurring';
import { RecurringApi } from '../recurring/recurring-api';
import { RecurringStore } from '../recurring/recurring-store';
import { lastLoadedValue } from '../shared/resource-value';
import { Invoice, invoicePurchaseDates } from './invoice';

export interface InvoiceOccurrences {
  readonly items: Signal<PendingOccurrence[]>;
  readonly total: Signal<number>;
  readonly estimated: Signal<boolean>;
  readonly failed: Signal<boolean>;
  reload(): void;
}

export function invoiceOccurrences(
  card: () => PaymentMethod | null,
  invoice: () => Invoice | null,
): InvoiceOccurrences {
  const api = inject(RecurringApi);
  const store = inject(RecurringStore);
  const dataChanges = inject(DataChanges);

  const dates = computed(() => {
    const currentCard = card();
    const currentInvoice = invoice();
    return currentCard && currentInvoice ? invoicePurchaseDates(currentInvoice, currentCard) : null;
  });
  const pending = rxResource({
    params: () => {
      const range = dates();
      return range
        ? { ...range, recurring: dataChanges.recurring(), expenses: dataChanges.expenses() }
        : undefined;
    },
    stream: ({ params }) => api.listPending(params.from, params.to),
  });
  const shownPending = lastLoadedValue(pending);
  const failed = computed(() => pending.status() === 'error' || store.failed());
  const items = computed(() => {
    const range = dates();
    const cardId = card()?.id;
    return range
      ? joinPending(store.recurring(), shownPending() ?? []).filter(
          ({ recurring, date }) =>
            recurring.paymentMethodId === cardId && date >= range.from && date <= range.to,
        )
      : [];
  });

  return {
    items,
    total: computed(() => items().reduce((sum, { recurring }) => sum + recurring.amount, 0)),
    estimated: computed(() => items().some(({ recurring }) => recurring.estimated)),
    failed,
    reload: () => {
      pending.reload();
      store.reload();
    },
  };
}
