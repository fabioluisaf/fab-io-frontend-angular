import { computed, inject, Signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../core/data-changes';
import { PaymentMethod } from '../payment-methods/payment-method';
import { joinPending, PendingOccurrence } from '../recurring/recurring';
import { RecurringApi } from '../recurring/recurring-api';
import { RecurringStore } from '../recurring/recurring-store';
import { addMonths } from '../shared/iso-date';
import { lastLoadedValue } from '../shared/resource-value';
import { Invoice, invoicePurchaseDates } from './invoice';

const MAX_MONTHS = 108;

export interface InvoicePlan {
  total: number;
  estimated: boolean;
}

export interface InvoiceOccurrences {
  readonly items: Signal<PendingOccurrence[]>;
  readonly failed: Signal<boolean>;
  planOf(invoice: Invoice): InvoicePlan;
  reload(): void;
}

export function pendingRange(
  card: Pick<PaymentMethod, 'closingDay'>,
  invoices: readonly Invoice[],
): { from: string; to: string } | null {
  const [first, last] = [invoices.at(0), invoices.at(-1)];
  const start = first ? invoicePurchaseDates(first, card) : null;
  const end = last ? invoicePurchaseDates(last, card) : null;
  if (!start || !end) {
    return null;
  }
  const earliest = `${addMonths(end.to.slice(0, 7), -MAX_MONTHS)}-01`;
  return { from: start.from > earliest ? start.from : earliest, to: end.to };
}

export function invoiceOccurrences(
  card: () => PaymentMethod | null,
  invoices: () => readonly Invoice[],
  selected: () => Invoice | null,
): InvoiceOccurrences {
  const api = inject(RecurringApi);
  const store = inject(RecurringStore);
  const dataChanges = inject(DataChanges);

  const range = computed(
    () => {
      const currentCard = card();
      return currentCard ? pendingRange(currentCard, invoices()) : null;
    },
    { equal: (a, b) => a?.from === b?.from && a?.to === b?.to },
  );
  const pending = rxResource({
    params: () => {
      const dates = range();
      return dates
        ? { ...dates, recurring: dataChanges.recurring(), expenses: dataChanges.expenses() }
        : undefined;
    },
    stream: ({ params }) => api.listPending(params.from, params.to),
  });
  const shownPending = lastLoadedValue(pending);
  const cardItems = computed(() =>
    joinPending(store.recurring(), shownPending() ?? []).filter(
      ({ recurring }) => recurring.paymentMethodId === card()?.id,
    ),
  );

  function itemsOf(invoice: Invoice): PendingOccurrence[] {
    const currentCard = card();
    const dates = currentCard && invoicePurchaseDates(invoice, currentCard);
    return dates ? cardItems().filter(({ date }) => date >= dates.from && date <= dates.to) : [];
  }

  return {
    items: computed(() => {
      const invoice = selected();
      return invoice ? itemsOf(invoice) : [];
    }),
    failed: computed(() => pending.status() === 'error' || store.failed()),
    planOf: (invoice) => {
      const items = itemsOf(invoice);
      return {
        total: items.reduce(
          (sum, { recurring }) => sum + recurring.amount,
          invoice.total + invoice.planned,
        ),
        estimated: items.some(({ recurring }) => recurring.estimated),
      };
    },
    reload: () => {
      pending.reload();
      store.reload();
    },
  };
}
