import { formatCurrency, formatDate, formatNumber } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
} from '@angular/core';
import { BarChart, ChartBar } from '../../shared/bar-chart/bar-chart';
import { parseIsoDate } from '../../shared/iso-date';
import { ChartPoint, ChartSeries, LineChart } from '../../shared/line-chart/line-chart';
import { Fill } from '../fueling';
import { averageKmPerLiter, monthlySpending } from '../fueling-insights';

const GASOLINE_COLOR = 'var(--color-chart-1)';
const ETHANOL_COLOR = 'var(--color-chart-2)';

@Component({
  selector: 'app-fueling-charts',
  imports: [BarChart, LineChart],
  templateUrl: './fueling-charts.html',
  styleUrl: './fueling-charts.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FuelingCharts {
  private readonly locale = inject(LOCALE_ID);

  readonly fills = input.required<readonly Fill[]>();

  private readonly oldestFirst = computed(() => [...this.fills()].reverse());

  protected readonly averageConsumption = computed(() => averageKmPerLiter(this.fills()));
  protected readonly consumption = computed<ChartSeries[]>(() => [
    {
      name: 'Consumo',
      color: GASOLINE_COLOR,
      points: this.points(
        (fill) => fill.kmPerLiter !== null,
        (fill) => fill.kmPerLiter ?? 0,
      ),
    },
  ]);
  protected readonly prices = computed<ChartSeries[]>(() => [
    {
      name: 'Gasolina',
      color: GASOLINE_COLOR,
      points: this.points(
        (fill) => fill.gasolineLiters > 0,
        (fill) => fill.gasolinePrice,
      ),
    },
    {
      name: 'Álcool',
      color: ETHANOL_COLOR,
      points: this.points(
        (fill) => fill.ethanolLiters > 0,
        (fill) => fill.ethanolPrice,
      ),
    },
  ]);
  protected readonly ethanol = computed<ChartSeries[]>(() => [
    {
      name: 'Álcool no tanque',
      color: ETHANOL_COLOR,
      points: this.points(
        () => true,
        (fill) => fill.tankEthanolShare * 100,
      ),
    },
  ]);
  protected readonly spending = computed<ChartBar[]>(() =>
    monthlySpending(this.fills()).map(({ month, total, count }) => {
      const date = parseIsoDate(month);

      return {
        id: month,
        label: formatDate(date, 'MMMM y', this.locale),
        tick: formatDate(date, date.getMonth() === 0 ? 'MMM yy' : 'MMM', this.locale),
        value: total,
        valueLabel: this.currency(total),
        detail: `em ${count} ${count === 1 ? 'abastecimento' : 'abastecimentos'}`,
      };
    }),
  );

  protected readonly gasolineColor = GASOLINE_COLOR;
  protected readonly ethanolColor = ETHANOL_COLOR;
  protected readonly whole = (value: number) => formatNumber(value, this.locale, '1.0-1');
  protected readonly price = (value: number) => formatNumber(value, this.locale, '1.2-2');
  protected readonly percent = (value: number) => `${formatNumber(value, this.locale, '1.0-0')}%`;
  protected readonly currency = (value: number) => formatCurrency(value, this.locale, 'R$');
  protected readonly kmPerLiter = (value: number) =>
    `${formatNumber(value, this.locale, '1.2-2')} km/L`;
  protected readonly share = (value: number) => `${formatNumber(value, this.locale, '1.1-1')}%`;

  private points(include: (fill: Fill) => boolean, value: (fill: Fill) => number): ChartPoint[] {
    return this.oldestFirst()
      .filter(include)
      .map((fill) => ({ time: parseIsoDate(fill.date).getTime(), value: value(fill) }));
  }
}
