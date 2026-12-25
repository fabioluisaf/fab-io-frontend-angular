const STEPS = [1, 2, 2.5, 5, 10];

export interface PlotArea {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function niceTicks(min: number, max: number, count = 4): number[] {
  const span = max - min || Math.abs(max) || 1;
  const raw = span / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = STEPS.map((factor) => factor * magnitude).find((value) => value >= raw) ?? raw;
  const first = Math.floor(min / step);
  const last = Math.max(Math.ceil(max / step), first + 1);

  return Array.from({ length: last - first + 1 }, (_, index) =>
    Number(((first + index) * step).toPrecision(12)),
  );
}

export function linearScale(
  [fromStart, fromEnd]: readonly [number, number],
  [toStart, toEnd]: readonly [number, number],
): (value: number) => number {
  const span = fromEnd - fromStart;

  return (value) =>
    span === 0 ? (toStart + toEnd) / 2 : toStart + ((value - fromStart) / span) * (toEnd - toStart);
}

export function monthTicks(from: number, to: number, limit = 7): number[] {
  const start = new Date(from);
  const months: number[] = [];
  const cursor = new Date(
    start.getFullYear(),
    start.getMonth() + (start.getDate() === 1 ? 0 : 1),
    1,
  );

  for (; cursor.getTime() <= to; cursor.setMonth(cursor.getMonth() + 1)) {
    months.push(cursor.getTime());
  }

  const every = [1, 2, 3, 6, 12].find((step) => months.length / step <= limit) ?? 12;

  return months.filter((time) => new Date(time).getMonth() % every === 0);
}

export function nearest(values: readonly number[], target: number): number | null {
  return values.reduce<number | null>(
    (best, value) =>
      best === null || Math.abs(value - target) < Math.abs(best - target) ? value : best,
    null,
  );
}
