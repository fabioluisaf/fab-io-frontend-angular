import { describeFrequency, needsAttention, yearlyCost } from './recurring';
import { buildRecurring } from './testing/recurring-builder';

describe('recurring', () => {
  it('should describe how often it repeats', () => {
    expect(describeFrequency('MENSAL', 1)).toBe('Todo mês');
    expect(describeFrequency('SEMANAL', 2)).toBe('A cada 2 semanas');
    expect(describeFrequency('ANUAL', 3)).toBe('A cada 3 anos');
  });

  it('should add up the yearly cost leaving out what has already ended', () => {
    expect(
      yearlyCost([
        buildRecurring({ amount: 100 }),
        buildRecurring({ amount: 60, frequency: 'SEMANAL', interval: 2 }),
        buildRecurring({ amount: 1200, frequency: 'ANUAL' }),
        buildRecurring({ amount: 999, nextDate: null }),
      ]),
    ).toBe(1200 + 1560 + 1200);
  });

  it('should need attention when late, or today unless it is automatic', () => {
    const needs = (automatic: boolean, date: string) =>
      needsAttention({ recurring: buildRecurring({ automatic }), date }, '2026-11-30');

    expect(needs(true, '2026-11-29')).toBe(true);
    expect(needs(true, '2026-11-30')).toBe(false);
    expect(needs(false, '2026-11-30')).toBe(true);
    expect(needs(false, '2026-12-01')).toBe(false);
  });
});
