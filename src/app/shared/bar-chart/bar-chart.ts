import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { linearScale, niceTicks, PlotArea } from '../chart/chart-scale';
import { plotWidth } from '../chart/plot-width';

export interface ChartBar {
  id: string;
  label: string;
  tick: string;
  value: number;
  valueLabel: string;
  detail?: string;
  trend?: number;
  trendLabel?: string;
}

const HEIGHT = 220;
const MAX_BAR = 28;
const MAX_TICKS = 12;
const RADIUS = 4;

@Component({
  selector: 'app-bar-chart',
  templateUrl: './bar-chart.html',
  styleUrls: ['../chart/chart.css', './bar-chart.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarChart {
  readonly label = input.required<string>();
  readonly bars = input.required<readonly ChartBar[]>();
  readonly color = input('var(--color-chart-1)');
  readonly trendName = input('');
  readonly trendColor = input('var(--color-text)');
  readonly tickFormat = input<(value: number) => string>(String);

  protected readonly height = HEIGHT;
  protected readonly width = plotWidth();
  protected readonly hoveredId = signal<string | null>(null);

  protected readonly area = computed<PlotArea>(() => ({
    left: 44,
    right: this.width() - 16,
    top: 8,
    bottom: HEIGHT - 22,
  }));

  protected readonly layout = computed(() => {
    const bars = this.bars();
    if (bars.length === 0) {
      return null;
    }
    const area = this.area();
    const ticks = niceTicks(
      0,
      Math.max(...bars.map(({ value, trend }) => Math.max(value, trend ?? 0))),
    );
    const y = linearScale([0, ticks[ticks.length - 1]], [area.bottom, area.top]);
    const band = (area.right - area.left) / bars.length;
    const size = Math.max(Math.min(band - 2, MAX_BAR), 1);
    const every = Math.ceil(bars.length / MAX_TICKS);
    const format = this.tickFormat();
    const center = (index: number) => area.left + band * (index + 0.5);

    return {
      band,
      trend: bars
        .flatMap(({ trend }, index) => (trend === undefined ? [] : [{ index, trend }]))
        .map(
          ({ index, trend }, position) =>
            `${position ? 'L' : 'M'}${round(center(index))} ${round(y(trend))}`,
        )
        .join(''),
      yTicks: ticks.map((value) => ({ y: y(value), label: format(value) })),
      bars: bars.map((bar, index) => {
        const middle = center(index);

        return {
          ...bar,
          center: middle,
          start: middle - band / 2,
          trendY: bar.trend === undefined ? null : y(bar.trend),
          path: barPath(middle - size / 2, size, y(bar.value), area.bottom),
          showTick: index % every === 0,
        };
      }),
    };
  });

  protected readonly hover = computed(() => {
    const id = this.hoveredId();

    return this.layout()?.bars.find((bar) => bar.id === id) ?? null;
  });
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function barPath(left: number, size: number, top: number, base: number): string {
  const radius = Math.max(Math.min(RADIUS, size / 2, base - top), 0);

  return (
    `M${left} ${base}V${top + radius}q0 ${-radius} ${radius} ${-radius}` +
    `h${size - 2 * radius}q${radius} 0 ${radius} ${radius}V${base}Z`
  );
}
