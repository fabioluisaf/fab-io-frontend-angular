import { formatCurrency } from '@angular/common';
import { ForecastMonth } from '../planning/forecast-api';
import { MonthBar } from '../shared/month-strip/month-strip';

const MONTH_KEY = /^\d{4}-\d{2}$/;
export const MAX_BAR_MONTHS = 240;

export interface BarsSpan {
  start: string;
  count: number;
}

export function barsSpan(months: readonly string[]): BarsSpan | null {
  const keys = months.filter((month) => MONTH_KEY.test(month)).sort();
  const first = keys.at(0);
  const last = keys.at(-1);
  if (!first || !last) {
    return null;
  }
  const [firstYear, firstMonth] = first.split('-').map(Number);
  const [lastYear, lastMonth] = last.split('-').map(Number);
  const count = (lastYear - firstYear) * 12 + (lastMonth - firstMonth) + 1;
  return { start: first, count: Math.min(count, MAX_BAR_MONTHS) };
}

export function totalsBars(
  forecast: readonly ForecastMonth[],
  locale: string,
): ReadonlyMap<string, MonthBar> {
  const money = (value: number) => formatCurrency(value, locale, 'R$', 'BRL');
  return new Map(
    forecast.map((month) => {
      const spent = month.realized + month.installments;
      const approximate = month.estimated ? '~' : '';
      return [
        month.month,
        {
          amount: month.total,
          planned: month.total - spent,
          description: `${money(spent)} de ${approximate}${money(month.total)}`,
        },
      ];
    }),
  );
}
