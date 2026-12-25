import { formatDate } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
  signal,
} from '@angular/core';
import { linearScale, monthTicks, nearest, niceTicks, PlotArea } from '../chart/chart-scale';
import { plotWidth } from '../chart/plot-width';

export interface ChartPoint {
  time: number;
  value: number;
}

export interface ChartSeries {
  name: string;
  color: string;
  points: readonly ChartPoint[];
  trend?: boolean;
}

const HEIGHT = 220;
const END_LABEL_GAP = 15;

@Component({
  selector: 'app-line-chart',
  templateUrl: './line-chart.html',
  styleUrl: '../chart/chart.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineChart {
  private readonly locale = inject(LOCALE_ID);

  readonly label = input.required<string>();
  readonly series = input.required<readonly ChartSeries[]>();
  readonly reference = input<number | null>(null);
  readonly fromZero = input(false, { transform: booleanAttribute });
  readonly marks = input<'line' | 'points'>('line');
  readonly endLabels = input(false, { transform: booleanAttribute });
  readonly tickFormat = input<(value: number) => string>(String);
  readonly valueFormat = input<(value: number) => string>(String);

  protected readonly height = HEIGHT;
  protected readonly width = plotWidth();
  private readonly hoveredTime = signal<number | null>(null);

  private readonly points = computed(() => this.series().flatMap(({ points }) => points));
  private readonly times = computed(() =>
    [...new Set(this.points().map(({ time }) => time))].sort((a, b) => a - b),
  );

  protected readonly area = computed<PlotArea>(() => ({
    left: 44,
    right: this.width() - (this.endLabels() ? 72 : 16),
    top: 8,
    bottom: HEIGHT - 22,
  }));

  protected readonly layout = computed(() => {
    const points = this.points();
    if (points.length === 0) {
      return null;
    }
    const area = this.area();
    const values = points.map(({ value }) => value);
    const times = this.times();
    const ticks = niceTicks(this.fromZero() ? 0 : Math.min(...values), Math.max(...values));
    const x = linearScale([times[0], times[times.length - 1]], [area.left, area.right]);
    const y = linearScale([ticks[0], ticks[ticks.length - 1]], [area.bottom, area.top]);
    const lines = this.series()
      .filter(({ points }) => points.length > 0)
      .map(({ name, color, points, trend }) => {
        const last = points[points.length - 1];

        return {
          name,
          color,
          trend: trend ?? false,
          path: points
            .map(
              ({ time, value }, index) =>
                `${index ? 'L' : 'M'}${round(x(time))} ${round(y(value))}`,
            )
            .join(''),
          dots: points.map(({ time, value }) => ({ x: round(x(time)), y: round(y(value)) })),
          endX: x(last.time),
          endY: y(last.value),
          labelY: y(last.value),
        };
      });
    [...lines]
      .sort((a, b) => a.labelY - b.labelY)
      .forEach((line, index, sorted) => {
        if (index > 0 && line.labelY - sorted[index - 1].labelY < END_LABEL_GAP) {
          line.labelY = sorted[index - 1].labelY + END_LABEL_GAP;
        }
      });
    const format = this.tickFormat();
    const reference = this.reference();

    return {
      x,
      y,
      lines,
      yTicks: ticks.map((value) => ({ y: y(value), label: format(value) })),
      xTicks: monthTicks(times[0], times[times.length - 1]).map((time) => ({
        x: x(time),
        label: formatDate(time, new Date(time).getMonth() === 0 ? 'MMM yy' : 'MMM', this.locale),
      })),
      referenceY: reference === null ? null : y(reference),
    };
  });

  protected readonly hover = computed(() => {
    const time = this.hoveredTime();
    const layout = this.layout();
    if (time === null || !layout || !this.times().includes(time)) {
      return null;
    }
    const format = this.valueFormat();

    return {
      x: layout.x(time),
      title: formatDate(time, 'd MMM y', this.locale),
      rows: this.series().flatMap(({ name, color, points }) => {
        const point = points.find((candidate) => candidate.time === time);

        return point ? [{ name, color, y: layout.y(point.value), value: format(point.value) }] : [];
      }),
    };
  });

  protected onPointer(event: PointerEvent): void {
    const layout = this.layout();
    if (!layout) {
      return;
    }
    const plot = event.currentTarget as SVGElement;
    const position = event.clientX - plot.getBoundingClientRect().left;
    const positions = this.times().map((time) => layout.x(time));
    const closest = nearest(positions, position);
    this.hoveredTime.set(closest === null ? null : this.times()[positions.indexOf(closest)]);
  }

  protected onLeave(): void {
    this.hoveredTime.set(null);
  }
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
