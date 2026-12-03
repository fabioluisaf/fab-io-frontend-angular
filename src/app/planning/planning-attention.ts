import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../core/data-changes';
import { Observable } from 'rxjs';
import { joinPending, needsAttention, PendingDate } from '../recurring/recurring';
import { RecurringApi } from '../recurring/recurring-api';
import { RecurringStore } from '../recurring/recurring-store';
import { addMonths, lastDayOfMonth, todayIsoDate } from '../shared/iso-date';
import { lastLoadedValue } from '../shared/resource-value';
import { planEntries } from './plan';
import { PlannedStore } from './planned-store';

const YEARS_OF_PENDING = 9;
const MONTHS_AHEAD = 12;

export function firstPendingDate(today: string): string {
  return `${addMonths(today.slice(0, 7), -12 * YEARS_OF_PENDING)}-01`;
}

export function listLatePending(api: RecurringApi, today: string): Observable<PendingDate[]> {
  return api.listPending(firstPendingDate(today), today, 'atrasados');
}

export function listUpcomingPending(api: RecurringApi, today: string): Observable<PendingDate[]> {
  return api.listPending(
    firstPendingDate(today),
    lastDayOfMonth(addMonths(today.slice(0, 7), MONTHS_AHEAD - 1)),
    'proximos-meses',
  );
}

@Injectable({ providedIn: 'root' })
export class PlanningAttention {
  private readonly api = inject(RecurringApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly recurringStore = inject(RecurringStore);
  private readonly plannedStore = inject(PlannedStore);

  private readonly request = computed(() => ({
    recurring: this.dataChanges.recurring(),
    expenses: this.dataChanges.expenses(),
    today: todayIsoDate(),
  }));
  private readonly pending = rxResource({
    params: () => this.request(),
    stream: ({ params: { today } }) => listLatePending(this.api, today),
  });
  private readonly shownPending = lastLoadedValue(this.pending);

  readonly failed = computed(() => this.pending.status() === 'error');
  readonly occurrences = computed(() =>
    joinPending(this.recurringStore.recurring(), this.shownPending() ?? []).filter((occurrence) =>
      needsAttention(occurrence, this.request().today),
    ),
  );
  readonly recurringCount = computed(() => this.occurrences().length);
  readonly onceExpenses = computed(() =>
    this.plannedStore
      .expenses()
      .filter(({ date }) => date !== null && date <= this.request().today),
  );
  readonly onceCount = computed(() => this.onceExpenses().length);
  readonly entries = computed(() => planEntries(this.onceExpenses(), this.occurrences()));
  readonly total = computed(() => this.recurringCount() + this.onceCount());

  reload(): void {
    this.pending.reload();
  }
}
