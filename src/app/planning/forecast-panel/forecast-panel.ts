import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  LOCALE_ID,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../../core/data-changes';
import { expenseConfirmations } from '../../expenses/expense-confirmations';
import { SelectionTotal } from '../../expenses/selection-total/selection-total';
import { formatMonthTitle } from '../../expenses/timeline';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { lastLoadedValue } from '../../shared/resource-value';
import { withMember } from '../../shared/with-member';
import { FORECAST_MONTHS, ForecastApi, ForecastMonth } from '../forecast-api';
import { ForecastMonthSections } from '../forecast-month-sections/forecast-month-sections';
import { FORECAST_PARTS } from '../forecast-sections';

function barSize(month: ForecastMonth): number {
  return FORECAST_PARTS.reduce((sum, { key }) => sum + Math.max(0, month[key]), 0);
}

@Component({
  selector: 'app-forecast-panel',
  imports: [ConfirmDialog, CurrencyPipe, ForecastMonthSections, SelectionTotal],
  templateUrl: './forecast-panel.html',
  styleUrls: ['../forecast-colors.css', './forecast-panel.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.selecting]': 'selection().size > 0' },
})
export class ForecastPanel {
  private readonly api = inject(ForecastApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly locale = inject(LOCALE_ID);

  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  protected readonly confirmations = expenseConfirmations(this.confirmDialog);

  private readonly versions = computed(() => ({
    recurring: this.dataChanges.recurring(),
    expenses: this.dataChanges.expenses(),
  }));
  protected readonly visited = signal<ReadonlySet<string>>(new Set());
  protected readonly selection = linkedSignal<unknown, ReadonlyMap<string, number>>({
    source: () => this.versions(),
    computation: () => new Map(),
  });
  protected readonly selectionTotal = computed(() =>
    [...this.selection().values()].reduce((sum, amount) => sum + amount, 0),
  );

  protected readonly parts = FORECAST_PARTS;
  protected readonly forecast = rxResource({
    params: () => this.versions(),
    stream: () => this.api.load(FORECAST_MONTHS),
  });
  protected readonly shown = lastLoadedValue(this.forecast);

  protected readonly months = computed(() => {
    const months = this.shown() ?? [];
    const largest = Math.max(1, ...months.map(barSize));
    return months.map((month) => ({
      ...month,
      title: formatMonthTitle(`${month.month}-01`, this.locale),
      segments: FORECAST_PARTS.map(({ key, label, color }) => ({
        color,
        key,
        label,
        amount: month[key],
        share: (Math.max(0, month[key]) / largest) * 100,
      })).filter(({ share }) => share > 0),
      yearly: month.items.filter(({ frequency }) => frequency === 'ANUAL'),
    }));
  });
  protected readonly total = computed(() =>
    this.months().reduce((sum, month) => sum + month.total, 0),
  );
  protected readonly average = computed(() => this.total() / Math.max(1, this.months().length));
  protected readonly highest = computed(() =>
    this.months().reduce<(ForecastMonth & { title: string }) | null>(
      (highest, month) => (highest && highest.total >= month.total ? highest : month),
      null,
    ),
  );
  protected readonly hasEstimates = computed(() =>
    this.months().some(({ estimated }) => estimated),
  );

  protected visit(month: string, event: Event): void {
    if ((event.target as HTMLDetailsElement).open) {
      this.visited.update((visited) => withMember(visited, month, true));
    }
  }

  protected clearSelection(): void {
    this.selection.set(new Map());
  }
}
