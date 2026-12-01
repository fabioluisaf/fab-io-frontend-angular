import { CurrencyPipe, formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
} from '@angular/core';
import { parseIsoDate, todayIsoDate } from '../../shared/iso-date';
import { Invoice, invoiceStatus, InvoiceStatus } from '../invoice';
import { InvoicePlan } from '../invoice-occurrences';

const STATUS_LABELS: Readonly<Record<InvoiceStatus, string>> = {
  open: 'Aberta',
  closed: 'Fechada',
  past: 'Encerrada',
};

@Component({
  selector: 'app-invoice-summary',
  imports: [CurrencyPipe],
  templateUrl: './invoice-summary.html',
  styleUrl: './invoice-summary.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceSummary {
  private readonly locale = inject(LOCALE_ID);
  private readonly today = todayIsoDate();

  readonly invoice = input.required<Invoice>();
  readonly color = input<string | null>(null);
  readonly plan = input.required<InvoicePlan>();
  readonly direction = input<'forward' | 'back'>('forward');

  protected readonly statusLabels = STATUS_LABELS;
  protected readonly status = computed(() => invoiceStatus(this.invoice(), this.today));
  protected readonly title = computed(
    () =>
      `Fatura de ${formatDate(parseIsoDate(this.invoice().dueDate), "MMMM 'de' y", this.locale)}`,
  );
  protected readonly closingDay = computed(() => this.dayOf(this.invoice().closingDate));
  protected readonly dueDay = computed(() => this.dayOf(this.invoice().dueDate));

  private dayOf(iso: string): string {
    return formatDate(parseIsoDate(iso), "d 'de' MMM", this.locale).replace('.', '');
  }
}
