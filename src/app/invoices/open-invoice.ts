import { computed, inject, Injectable, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../core/data-changes';
import { ExpensesApi } from '../expenses/expenses-api';
import { PaymentMethodsApi } from '../payment-methods/payment-methods-api';
import { daysBetween, todayIsoDate } from '../shared/iso-date';
import { lastLoadedValue, valueOr } from '../shared/resource-value';
import { cardSelection } from './card-selection';
import { expectedOpenInvoice, Invoice } from './invoice';
import { invoiceOccurrences } from './invoice-occurrences';
import { InvoicesApi } from './invoices-api';

const RECENT_EXPENSES = 5;

@Injectable()
export class OpenInvoice {
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);
  private readonly invoicesApi = inject(InvoicesApi);
  private readonly expensesApi = inject(ExpensesApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly today = todayIsoDate();

  private readonly methods = rxResource({
    params: () => this.dataChanges.paymentMethods(),
    stream: () => this.paymentMethodsApi.list(),
  });
  private readonly shownMethods = lastLoadedValue(this.methods);
  readonly selection = cardSelection(() => this.shownMethods() ?? []);

  private readonly invoices = rxResource({
    params: () => {
      const id = this.selection.cardId();
      return id ? { id, version: this.dataChanges.expenses() } : undefined;
    },
    stream: ({ params }) => this.invoicesApi.list(params.id),
  });
  private readonly shownInvoices = linkedSignal<
    { cardId: string | null; invoices: Invoice[] | undefined },
    Invoice[] | undefined
  >({
    source: () => ({
      cardId: this.selection.cardId(),
      invoices: valueOr(this.invoices, undefined),
    }),
    computation: ({ cardId, invoices }, previous) =>
      invoices ?? (previous?.source.cardId === cardId ? previous.value : undefined),
  });
  readonly failed = computed(
    () => this.methods.status() === 'error' || this.invoices.status() === 'error',
  );
  readonly invoice = computed<Invoice | null>(() => {
    const card = this.selection.card();
    const expected = card && expectedOpenInvoice(card, this.today);
    const invoices = this.shownInvoices();
    if (!expected || !invoices) {
      return null;
    }
    const month = expected.closingDate.slice(0, 7);
    return invoices.find(({ closingDate }) => closingDate.startsWith(month)) ?? expected;
  });
  readonly daysToClose = computed(() => {
    const invoice = this.invoice();
    return invoice ? daysBetween(this.today, invoice.closingDate) : 0;
  });

  private readonly entries = rxResource({
    params: () => {
      const id = this.invoice()?.id;
      return id ? { id, version: this.dataChanges.expenses() } : undefined;
    },
    stream: ({ params }) => this.expensesApi.listByInvoice(params.id),
  });
  private readonly loadedEntries = lastLoadedValue(this.entries);
  private readonly shownEntries = computed(() =>
    this.invoice()?.id ? this.loadedEntries() : undefined,
  );
  private readonly occurrences = invoiceOccurrences(
    () => this.selection.card(),
    () => {
      const invoice = this.invoice();
      return invoice ? [invoice] : [];
    },
    () => this.invoice(),
  );
  readonly plan = computed(() => {
    const invoice = this.invoice();
    return invoice ? this.occurrences.planOf(invoice) : { total: 0, estimated: false };
  });
  readonly recent = computed(() =>
    [...(this.shownEntries()?.realized ?? [])]
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
      .slice(0, RECENT_EXPENSES),
  );

  reload(): void {
    this.methods.reload();
    this.invoices.reload();
  }
}
