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
    const ticks = niceTicks(0, Math.max(...bars.map(({ value }) => value)));
    const y = linearScale([0, ticks[ticks.length - 1]], [area.bottom, area.top]);
    const band = (area.right - area.left) / bars.length;
    const size = Math.max(Math.min(band - 2, MAX_BAR), 1);
    const every = Math.ceil(bars.length / MAX_TICKS);
    const format = this.tickFormat();

    return {
      band,
      yTicks: ticks.map((value) => ({ y: y(value), label: format(value) })),
      bars: bars.map((bar, index) => {
        const center = area.left + band * (index + 0.5);

        return {
          ...bar,
          center,
          start: center - band / 2,
          path: barPath(center - size / 2, size, y(bar.value), area.bottom),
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

function barPath(left: number, size: number, top: number, base: number): string {
  const radius = Math.max(Math.min(RADIUS, size / 2, base - top), 0);

  return (
    `M${left} ${base}V${top + radius}q0 ${-radius} ${radius} ${-radius}` +
    `h${size - 2 * radius}q${radius} 0 ${radius} ${radius}V${base}Z`
  );
}
