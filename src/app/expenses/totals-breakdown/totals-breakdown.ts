import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronRight, LucideX } from '@lucide/angular';
import { OpenInvoices } from '../../invoices/open-invoices';

@Component({
  selector: 'app-totals-breakdown',
  imports: [CurrencyPipe, LucideChevronRight, LucideX, RouterLink],
  templateUrl: './totals-breakdown.html',
  styleUrl: './totals-breakdown.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [OpenInvoices],
})
export class TotalsBreakdown {
  protected readonly invoices = inject(OpenInvoices);

  readonly filtering = input.required<boolean>();
  readonly filteredTotal = input.required<number | null>();
  readonly filteredLoading = input(false);
  readonly selectedCount = input.required<number>();
  readonly selectedTotal = input.required<number>();
  readonly filtersCleared = output<void>();
  readonly selectionCleared = output<void>();

  protected readonly invoiceNote = computed(() => {
    if (this.invoices.failed()) {
      return 'não foi possível carregar';
    }
    const days = this.invoices.daysToClose();
    if (days === null) {
      return '';
    }
    const subject = this.invoices.cards().length > 1 ? 'próxima fecha' : 'fecha';
    return days === 0 ? `${subject} hoje` : `${subject} em ${days} ${days === 1 ? 'dia' : 'dias'}`;
  });
}
