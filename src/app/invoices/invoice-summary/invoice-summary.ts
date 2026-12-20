import { CurrencyPipe, formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
} from '@angular/core';
import { nextBusinessDay } from '../../shared/business-day';
import { parseIsoDate } from '../../shared/iso-date';
import { Invoice } from '../invoice';
import { InvoicePlan } from '../invoice-occurrences';

interface CalendarDay {
  readonly iso: string;
  readonly month: string;
  readonly day: string;
}

@Component({
  selector: 'app-invoice-summary',
  imports: [CurrencyPipe],
  templateUrl: './invoice-summary.html',
  styleUrl: './invoice-summary.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceSummary {
  private readonly locale = inject(LOCALE_ID);

  readonly invoice = input.required<Invoice>();
  readonly color = input<string | null>(null);
  readonly plan = input.required<InvoicePlan>();
  readonly direction = input<'forward' | 'back'>('forward');

  protected readonly title = computed(
    () =>
      `Fatura de ${formatDate(parseIsoDate(this.invoice().dueDate), "MMMM 'de' y", this.locale)}`,
  );
  protected readonly closingDay = computed(() => this.dayOf(this.invoice().closingDate));
  protected readonly dueDay = computed(() => this.dayOf(nextBusinessDay(this.invoice().dueDate)));

  private dayOf(iso: string): CalendarDay {
    const date = parseIsoDate(iso);

    return {
      iso,
      month: formatDate(date, 'MMM', this.locale).replace('.', ''),
      day: formatDate(date, 'd', this.locale),
    };
  }
}
