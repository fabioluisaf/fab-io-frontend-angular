import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, LOCALE_ID } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../../core/data-changes';
import { formatMonthTitle } from '../../expenses/timeline';
import { lastLoadedValue } from '../../shared/resource-value';
import { ForecastApi, ForecastMonth } from '../forecast-api';

const MONTHS = 12;

type Part = 'realized' | 'installments' | 'planned' | 'recurring';

const PARTS: readonly { key: Part; label: string }[] = [
  { key: 'realized', label: 'Realizado' },
  { key: 'installments', label: 'Parcelas' },
  { key: 'planned', label: 'Planejado' },
  { key: 'recurring', label: 'Recorrente' },
];

function barSize(month: ForecastMonth): number {
  return PARTS.reduce((sum, { key }) => sum + Math.max(0, month[key]), 0);
}

@Component({
  selector: 'app-forecast-panel',
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './forecast-panel.html',
  styleUrl: './forecast-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForecastPanel {
  private readonly api = inject(ForecastApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly locale = inject(LOCALE_ID);

  protected readonly parts = PARTS;
  protected readonly forecast = rxResource({
    params: () => ({
      recurring: this.dataChanges.recurring(),
      expenses: this.dataChanges.expenses(),
    }),
    stream: () => this.api.load(MONTHS),
  });
  protected readonly shown = lastLoadedValue(this.forecast);

  protected readonly months = computed(() => {
    const months = this.shown() ?? [];
    const largest = Math.max(1, ...months.map(barSize));
    return months.map((month) => ({
      ...month,
      title: formatMonthTitle(`${month.month}-01`, this.locale),
      segments: PARTS.map(({ key, label }) => ({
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
}
