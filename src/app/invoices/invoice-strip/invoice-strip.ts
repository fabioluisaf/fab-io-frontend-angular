import { CurrencyPipe, DatePipe, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { nextBusinessDay } from '../../shared/business-day';
import { SegmentedSelector } from '../../shared/segmented-selector/segmented-selector';
import { invoicePurchaseDates } from '../invoice';
import { OpenInvoice } from '../open-invoice';

@Component({
  selector: 'app-invoice-strip',
  imports: [CurrencyPipe, DatePipe, NgOptimizedImage, SegmentedSelector],
  templateUrl: './invoice-strip.html',
  styleUrl: './invoice-strip.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceStrip {
  protected readonly data = inject(OpenInvoice);
  protected readonly selection = this.data.selection;
  protected readonly purchases = computed(() => {
    const invoice = this.data.invoice();
    const card = this.selection.card();
    return invoice && card ? invoicePurchaseDates(invoice, card) : null;
  });
  protected readonly due = computed(() => {
    const invoice = this.data.invoice();
    return invoice ? nextBusinessDay(invoice.dueDate) : null;
  });
  protected readonly dueMoved = computed(() => this.due() !== this.data.invoice()?.dueDate);
}
