import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../core/data-changes';
import { ExpensesApi } from '../expenses/expenses-api';
import { lastLoadedValue } from '../shared/resource-value';

@Injectable({ providedIn: 'root' })
export class PlannedStore {
  private readonly api = inject(ExpensesApi);
  private readonly dataChanges = inject(DataChanges);

  private readonly resource = rxResource({
    params: () => this.dataChanges.expenses(),
    stream: () => this.api.listPlanned(),
  });
  private readonly shown = lastLoadedValue(this.resource);

  readonly loaded = computed(() => this.shown() !== undefined);
  readonly failed = computed(() => this.resource.status() === 'error');
  readonly expenses = computed(() => this.shown() ?? []);

  reload(): void {
    this.resource.reload();
  }
}
