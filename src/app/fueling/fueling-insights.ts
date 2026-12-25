import { addMonths, isoDate, parseIsoDate } from '../shared/iso-date';
import { Fill } from './fueling';

export type FuelingPeriod = '6' | '12' | 'all';

export const FUELING_PERIODS: readonly { value: FuelingPeriod; label: string }[] = [
  { value: '6', label: '6 meses' },
  { value: '12', label: '12 meses' },
  { value: 'all', label: 'Tudo' },
];

export const RECENT_FILLS = 5;

export interface FuelingSummary {
  latest: Fill;
  recentKmPerLiter: number | null;
  periodKmPerLiter: number | null;
  recentCostPerKm: number | null;
  recentDistance: number;
  month: string;
  monthSpent: number;
  monthFills: number;
  previousMonthSpent: number;
}

export interface MonthSpending {
  month: string;
  total: number;
  count: number;
}

export function fillsInPeriod(
  fills: readonly Fill[],
  period: FuelingPeriod,
  today: string,
): readonly Fill[] {
  if (period === 'all') {
    return fills;
  }
  const date = parseIsoDate(today);
  const since = isoDate(
    new Date(date.getFullYear(), date.getMonth() - Number(period), date.getDate()),
  );

  return fills.filter((fill) => fill.date > since);
}

export function averageKmPerLiter(fills: readonly Fill[]): number | null {
  const measured = fills.filter((fill) => fill.distance !== null);
  const liters = sum(measured, (fill) => fill.liters);

  return liters > 0 ? sum(measured, (fill) => fill.distance ?? 0) / liters : null;
}

export function fuelingSummary(
  fills: readonly Fill[],
  shown: readonly Fill[],
  today: string,
): FuelingSummary | null {
  if (fills.length === 0) {
    return null;
  }
  const recent = fills.filter((fill) => fill.distance !== null).slice(0, RECENT_FILLS);
  const recentDistance = sum(recent, (fill) => fill.distance ?? 0);
  const month = today.slice(0, 7);
  const ofMonth = fills.filter((fill) => fill.date.startsWith(month));
  const previousMonth = addMonths(month, -1);

  return {
    latest: fills[0],
    recentKmPerLiter: averageKmPerLiter(recent),
    periodKmPerLiter: averageKmPerLiter(shown),
    recentCostPerKm:
      recentDistance > 0 ? sum(recent, (fill) => fill.totalPaid) / recentDistance : null,
    recentDistance,
    month,
    monthSpent: sum(ofMonth, (fill) => fill.totalPaid),
    monthFills: ofMonth.length,
    previousMonthSpent: sum(
      fills.filter((fill) => fill.date.startsWith(previousMonth)),
      (fill) => fill.totalPaid,
    ),
  };
}

export function monthlySpending(fills: readonly Fill[]): MonthSpending[] {
  if (fills.length === 0) {
    return [];
  }
  const months = fills.map((fill) => fill.date.slice(0, 7)).sort();
  const last = months[months.length - 1];
  const spending: MonthSpending[] = [];

  for (let month = months[0]; month <= last; month = addMonths(month, 1)) {
    const ofMonth = fills.filter((fill) => fill.date.startsWith(month));
    spending.push({ month, total: sum(ofMonth, (fill) => fill.totalPaid), count: ofMonth.length });
  }

  return spending;
}

function sum(fills: readonly Fill[], value: (fill: Fill) => number): number {
  return fills.reduce((total, fill) => total + value(fill), 0);
}
