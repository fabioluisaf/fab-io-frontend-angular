import { formatDate, NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DataChanges } from '../../core/data-changes';
import { ExpensesApi } from '../../expenses/expenses-api';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { SegmentedSelector } from '../../shared/segmented-selector/segmented-selector';
import { valueOr } from '../../shared/resource-value';
import { totalAmount } from '../../expenses/expense';
import { cardSelection } from '../card-selection';
import { InvoiceBrief } from '../invoice-brief/invoice-brief';
import { InvoiceSummary } from '../invoice-summary/invoice-summary';
import { InvoicesApi } from '../invoices-api';

@Component({
  selector: 'app-month-invoice-card',
  imports: [InvoiceBrief, InvoiceSummary, NgOptimizedImage, RouterLink, SegmentedSelector],
  templateUrl: './month-invoice-card.html',
  styleUrl: './month-invoice-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthInvoiceCard {
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);
  private readonly invoicesApi = inject(InvoicesApi);
  private readonly expensesApi = inject(ExpensesApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly locale = inject(LOCALE_ID);

  readonly period = input.required<string>();

  private readonly methods = rxResource({
    params: () => this.dataChanges.paymentMethods(),
    stream: () => this.paymentMethodsApi.list(),
  });

  private readonly selection = cardSelection(() => valueOr(this.methods, []));
  protected readonly cards = this.selection.cards;
  protected readonly cardOptions = this.selection.options;
  protected readonly cardId = this.selection.cardId;
  protected readonly card = this.selection.card;

  private readonly invoices = rxResource({
    params: () => {
      const id = this.cardId();
      return id ? { id, version: this.dataChanges.expenses() } : undefined;
    },
    stream: ({ params }) => this.invoicesApi.list(params.id),
  });

  protected readonly invoicesLoaded = computed(() => this.invoices.hasValue());
  private readonly invoiceList = computed(() => valueOr(this.invoices, []));
  private readonly invoiceIndex = computed(() =>
    this.invoiceList().findIndex(({ dueDate }) => dueDate.startsWith(this.period())),
  );
  protected readonly invoice = computed(() => this.invoiceList()[this.invoiceIndex()] ?? null);
  protected readonly previousInvoice = computed(() =>
    this.invoiceIndex() > 0 ? this.invoiceList()[this.invoiceIndex() - 1] : null,
  );
  protected readonly nextInvoice = computed(() =>
    this.invoiceIndex() >= 0 ? (this.invoiceList()[this.invoiceIndex() + 1] ?? null) : null,
  );

  private readonly entries = rxResource({
    params: () => {
      const id = this.invoice()?.id;
      return id ? { id, version: this.dataChanges.expenses() } : undefined;
    },
    stream: ({ params }) => this.expensesApi.listByInvoice(params.id),
  });

  protected readonly plannedTotal = computed(() =>
    totalAmount(valueOr(this.entries, null)?.planned ?? []),
  );
  protected readonly monthLabel = computed(() => {
    const [year, month] = this.period().split('-').map(Number);
    return formatDate(new Date(year, month - 1, 1), "MMMM 'de' y", this.locale);
  });
}
