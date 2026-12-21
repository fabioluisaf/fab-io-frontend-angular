import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  LOCALE_ID,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ForecastApi, ForecastMonth } from '../../planning/forecast-api';
import { valueOr } from '../../shared/resource-value';
import { barsSpan, totalsBars } from '../totals-bars';
import { ForecastPanel } from '../../planning/forecast-panel/forecast-panel';
import { DataChanges } from '../../core/data-changes';
import { DateRange } from '../../shared/date-range';
import { mediaMatches } from '../../shared/media-matches';
import { onChange } from '../../shared/on-change';
import { MonthBar, MonthStrip } from '../../shared/month-strip/month-strip';
import { WIDE_SCREEN_QUERY } from '../../shared/wide-screen';
import { ExpenseFilter } from '../expense';
import { ExpenseFilters } from '../expense-filters';
import { ExpenseListSelection } from '../expense-list-selection';
import { monthSummary } from '../month-summary';
import { MonthTotals } from '../month-totals/month-totals';
import { currentPeriodKey, formatPeriodLabel } from '../timeline';
import { TotalsBreakdown } from '../totals-breakdown/totals-breakdown';
import { TotalsExpenses } from '../totals-expenses/totals-expenses';

@Component({
  selector: 'app-totals-page',
  imports: [ForecastPanel, MonthStrip, MonthTotals, RouterLink, TotalsBreakdown, TotalsExpenses],
  providers: [ExpenseListSelection],
  templateUrl: './totals-page.html',
  styleUrl: './totals-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TotalsPage {
  private readonly locale = inject(LOCALE_ID);
  private readonly expenseFilters = inject(ExpenseFilters);

  protected readonly filters = this.expenseFilters.active;
  protected readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  protected readonly period = signal(currentPeriodKey());
  protected readonly periodLabel = computed(() => formatPeriodLabel(this.period(), this.locale));
  protected readonly range = signal<DateRange | null>(null);
  protected readonly narrowed = computed(() => this.filters().length > 0 || this.range() !== null);
  protected readonly summary = monthSummary(this.period, () => true, this.range);
  private readonly forecastApi = inject(ForecastApi);
  private readonly dataVersion = inject(DataChanges).expenses;
  private readonly barsSpan = computed(() => barsSpan(this.summary.months()), {
    equal: (a, b) => a?.start === b?.start && a?.count === b?.count,
  });
  private readonly forecast = rxResource({
    params: () => {
      const span = this.barsSpan();
      return span ? { ...span, version: this.dataVersion() } : undefined;
    },
    stream: ({ params }) => this.forecastApi.load(params.count, params.start),
  });
  protected readonly monthBars = linkedSignal<
    ForecastMonth[] | undefined,
    ReadonlyMap<string, MonthBar>
  >({
    source: () => valueOr(this.forecast, undefined),
    computation: (forecast, previous) =>
      forecast ? totalsBars(forecast, this.locale) : (previous?.value ?? new Map()),
  }).asReadonly();
  protected readonly selection = inject(ExpenseListSelection);

  constructor() {
    onChange(inject(DataChanges).expenses, () => this.selection.clear());
  }

  protected toggleFilter(filter: ExpenseFilter): void {
    this.expenseFilters.toggle(filter);
  }

  protected clearFilters(): void {
    this.expenseFilters.clear();
    this.range.set(null);
  }
}
