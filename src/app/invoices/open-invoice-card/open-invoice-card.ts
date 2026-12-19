import { CurrencyPipe, DatePipe, NgOptimizedImage } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SegmentedSelector } from '../../shared/segmented-selector/segmented-selector';
import { InvoiceSummary } from '../invoice-summary/invoice-summary';
import { OpenInvoice } from '../open-invoice';

@Component({
  selector: 'app-open-invoice-card',
  imports: [
    CurrencyPipe,
    DatePipe,
    InvoiceSummary,
    NgOptimizedImage,
    RouterLink,
    SegmentedSelector,
  ],
  templateUrl: './open-invoice-card.html',
  styleUrl: './open-invoice-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OpenInvoiceCard {
  protected readonly data = inject(OpenInvoice);
  protected readonly selection = this.data.selection;

  readonly detailed = input(false, { transform: booleanAttribute });
  readonly hideLink = input(false, { transform: booleanAttribute });
}
