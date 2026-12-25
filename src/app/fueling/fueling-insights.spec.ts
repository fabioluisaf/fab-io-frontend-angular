import {
  averageKmPerLiter,
  fillsInPeriod,
  fuelingSummary,
  monthlySpending,
} from './fueling-insights';
import { buildFill } from './testing/fueling-builder';

describe('fueling insights', () => {
  const december = buildFill();
  const november = buildFill({
    id: 'a2',
    date: '2026-11-25',
    liters: 35.571,
    totalPaid: 193.09,
    distance: 375,
    kmPerLiter: 10.542,
  });
  const june = buildFill({
    id: 'a3',
    date: '2026-06-24',
    liters: 30,
    totalPaid: 150,
    distance: 300,
  });
  const first = buildFill({
    id: 'a4',
    date: '2025-12-24',
    liters: 20,
    totalPaid: 100,
    distance: null,
    kmPerLiter: null,
  });
  const fills = [december, november, june, first];

  it('should keep the fills of the last months, counted from today', () => {
    expect(fillsInPeriod(fills, '6', '2026-12-24')).toEqual([december, november]);
    expect(fillsInPeriod(fills, '6', '2026-12-23')).toEqual([december, november, june]);
    expect(fillsInPeriod(fills, '12', '2026-12-24')).toEqual([december, november, june]);
    expect(fillsInPeriod(fills, 'all', '2026-12-24')).toBe(fills);
  });

  it('should average the consumption by the distance and the liters, not by fill', () => {
    expect(averageKmPerLiter([december, november])).toBeCloseTo(706 / 69.962, 6);
    expect(averageKmPerLiter([december, first])).toBeCloseTo(331 / 34.391, 6);
    expect(averageKmPerLiter([first])).toBeNull();
    expect(averageKmPerLiter([])).toBeNull();
  });

  it('should sum up the recent fills, the period and the month', () => {
    const summary = fuelingSummary(fills, [december, november], '2026-12-24')!;

    expect(summary.latest).toBe(december);
    expect(summary.recentDistance).toBe(1006);
    expect(summary.recentKmPerLiter).toBeCloseTo(1006 / 99.962, 6);
    expect(summary.periodKmPerLiter).toBeCloseTo(706 / 69.962, 6);
    expect(summary.recentCostPerKm).toBeCloseTo(536.93 / 1006, 6);
    expect(summary.month).toBe('2026-12');
    expect(summary.monthSpent).toBeCloseTo(193.84, 2);
    expect(summary.monthFills).toBe(1);
    expect(summary.previousMonthSpent).toBeCloseTo(193.09, 2);
  });

  it('should have no averages with a single fill and no summary without fills', () => {
    const summary = fuelingSummary([first], [first], '2026-01-10')!;

    expect(summary.recentKmPerLiter).toBeNull();
    expect(summary.recentCostPerKm).toBeNull();
    expect(summary.monthSpent).toBe(0);
    expect(summary.previousMonthSpent).toBe(100);
    expect(fuelingSummary([], [], '2026-12-24')).toBeNull();
  });

  it('should total the spending of each month, with the empty ones in between', () => {
    const second = buildFill({ id: 'a5', date: '2026-11-01', totalPaid: 100 });

    const spending = monthlySpending([
      december,
      november,
      second,
      buildFill({ date: '2026-09-05' }),
    ]);

    expect(spending.map(({ month, count }) => [month, count])).toEqual([
      ['2026-09', 1],
      ['2026-10', 0],
      ['2026-11', 2],
      ['2026-12', 1],
    ]);
    expect(spending.map(({ total }) => Math.round(total * 100))).toEqual([19384, 0, 29309, 19384]);
    expect(monthlySpending([])).toEqual([]);
  });
});
