import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { forkJoin, map } from 'rxjs';
import { DataChanges } from '../core/data-changes';
import { daysBetween, todayIsoDate } from '../shared/iso-date';
import { lastLoadedValue } from '../shared/resource-value';
import { openInvoiceOf } from './invoice';
import { InvoiceCards } from './invoice-cards';
import { InvoicesApi } from './invoices-api';

@Injectable()
export class OpenInvoices {
  private readonly api = inject(InvoicesApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly today = todayIsoDate();

  readonly cards = inject(InvoiceCards).selection.cards;

  private readonly invoices = rxResource({
    params: () => {
      const cards = this.cards();
      return cards.length > 0 ? { cards, version: this.dataChanges.expenses() } : undefined;
    },
    stream: ({ params }) =>
      forkJoin(
        params.cards.map((card) =>
          this.api.list(card.id).pipe(map((invoices) => openInvoiceOf(card, invoices, this.today))),
        ),
      ),
  });
  private readonly shownInvoices = lastLoadedValue(this.invoices);

  readonly failed = computed(() => this.invoices.status() === 'error');
  readonly total = computed(
    () => this.shownInvoices()?.reduce((sum, invoice) => sum + (invoice?.total ?? 0), 0) ?? null,
  );
  readonly daysToClose = computed(() => {
    const days = (this.shownInvoices() ?? []).flatMap((invoice) =>
      invoice ? [daysBetween(this.today, invoice.closingDate)] : [],
    );
    return days.length > 0 ? Math.min(...days) : null;
  });
}
