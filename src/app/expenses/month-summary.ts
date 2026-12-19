import { computed, inject, linkedSignal, Signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { DataChanges } from '../core/data-changes';
import { isoMonth } from '../shared/iso-date';
import { onChange } from '../shared/on-change';
import { valueOr } from '../shared/resource-value';
import { FilteredTotals, MonthTotals } from './expense';
import { ExpenseFilters } from './expense-filters';
import { ExpensesApi } from './expenses-api';
import { currentPeriodKey, monthRange, UNDATED_PERIOD_KEY } from './timeline';

export interface MonthSummary {
  readonly months: Signal<string[]>;
  readonly totals: Signal<MonthTotals | undefined>;
  readonly totalsLoading: Signal<boolean>;
  readonly totalsFailed: Signal<boolean>;
  readonly filtered: Signal<FilteredTotals | undefined>;
  readonly filteredLoading: Signal<boolean>;
  refresh(): void;
}

export function monthSummary(
  period: Signal<string>,
  enabled: () => boolean = () => true,
): MonthSummary {
  const api = inject(ExpensesApi);
  const filters = inject(ExpenseFilters).active;
  const dataVersion = inject(DataChanges).expenses;

  const periods = rxResource({
    params: () => (enabled() ? {} : undefined),
    stream: () => forkJoin([api.listPeriods('realized'), api.listPeriods('planned')]),
  });
  const totals = rxResource({
    params: () => (enabled() ? period() : undefined),
    stream: ({ params }) => api.getMonthTotals(params),
  });
  const filtered = rxResource({
    params: () =>
      enabled() && filters().length > 0
        ? { period: period(), filters: filters(), version: dataVersion() }
        : undefined,
    stream: ({ params }) => api.getFilteredTotals(params.period, params.filters),
  });
  const totalsFailed = computed(() => totals.status() === 'error');

  const refresh = () => {
    totals.reload();
    periods.reload();
    filtered.reload();
  };
  onChange(dataVersion, refresh);

  return {
    months: computed(() =>
      monthRange([
        ...valueOr(periods, [])
          .flat()
          .map(({ year, month }) => (year && month ? isoMonth(year, month) : UNDATED_PERIOD_KEY)),
        currentPeriodKey(),
        period(),
      ]),
    ),
    totals: linkedSignal<
      { value: MonthTotals | undefined; failed: boolean },
      MonthTotals | undefined
    >({
      source: () => ({ value: valueOr(totals, undefined), failed: totalsFailed() }),
      computation: ({ value, failed }, previous) =>
        failed ? undefined : (value ?? previous?.value),
    }).asReadonly(),
    totalsLoading: totals.isLoading,
    totalsFailed,
    filtered: linkedSignal<FilteredTotals | undefined, FilteredTotals | undefined>({
      source: () => valueOr(filtered, undefined),
      computation: (value, previous) =>
        value ?? (filters().length > 0 ? previous?.value : undefined),
    }).asReadonly(),
    filteredLoading: filtered.isLoading,
    refresh,
  };
}
