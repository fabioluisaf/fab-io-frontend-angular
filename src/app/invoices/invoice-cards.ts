import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../core/data-changes';
import { PaymentMethodsApi } from '../payment-methods/payment-methods-api';
import { lastLoadedValue } from '../shared/resource-value';
import { cardSelection } from './card-selection';

@Injectable({ providedIn: 'root' })
export class InvoiceCards {
  private readonly api = inject(PaymentMethodsApi);
  private readonly dataChanges = inject(DataChanges);

  private readonly methods = rxResource({
    params: () => this.dataChanges.paymentMethods(),
    stream: () => this.api.list(),
  });
  private readonly shownMethods = lastLoadedValue(this.methods);

  readonly loaded = computed(() => this.shownMethods() !== undefined);
  readonly selection = cardSelection(() => this.shownMethods() ?? []);
}
