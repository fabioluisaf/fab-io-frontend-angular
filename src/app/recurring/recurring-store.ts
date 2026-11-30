import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../core/data-changes';
import { lastLoadedValue } from '../shared/resource-value';
import { RecurringApi } from './recurring-api';

@Injectable({ providedIn: 'root' })
export class RecurringStore {
  private readonly api = inject(RecurringApi);
  private readonly dataChanges = inject(DataChanges);

  private readonly resource = rxResource({
    params: () => ({
      recurring: this.dataChanges.recurring(),
      expenses: this.dataChanges.expenses(),
    }),
    stream: () => this.api.list(),
  });
  private readonly shown = lastLoadedValue(this.resource);

  readonly loaded = computed(() => this.shown() !== undefined);
  readonly failed = computed(() => this.resource.status() === 'error');
  readonly recurring = computed(() => this.shown() ?? []);
  readonly pendingCount = computed(() =>
    this.recurring().reduce((count, { pending }) => count + pending, 0),
  );

  reload(): void {
    this.resource.reload();
  }
}
