import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { ForecastMonth } from '../planning/forecast-api';
import { barsSpan, MAX_BAR_MONTHS, totalsBars } from './totals-bars';

registerLocaleData(localePt);

describe('totals bars', () => {
  it('should span from the first to the last month, ignoring the undated key', () => {
    expect(barsSpan(['2026-11', 'sem-data', '2025-12', '2027-02'])).toEqual({
      start: '2025-12',
      count: 15,
    });
    expect(barsSpan(['sem-data'])).toBeNull();
    expect(barsSpan(['2000-01', '2050-01'])?.count).toBe(MAX_BAR_MONTHS);
  });

  it('should stack what was spent under what is planned for each month', () => {
    const month: ForecastMonth = {
      month: '2026-12',
      realized: 100,
      installments: 50,
      planned: 30,
      recurring: 20,
      total: 200,
      estimated: true,
      items: [],
    };

    const bar = totalsBars([month], 'pt').get('2026-12')!;

    expect(bar.amount).toBe(200);
    expect(bar.planned).toBe(50);
    expect(bar.description.replace(/\s/g, ' ')).toBe('R$ 150,00 de ~R$ 200,00');
  });
});
