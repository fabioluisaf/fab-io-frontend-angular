import {
  describeFrequency,
  describeSchedule,
  firstWeeklyDate,
  needsAttention,
  Weekday,
  yearlyCost,
} from './recurring';
import { buildRecurring } from './testing/recurring-builder';

describe('recurring', () => {
  it('should describe how often it repeats', () => {
    expect(describeFrequency('MENSAL', 1)).toBe('Todo mês');
    expect(describeFrequency('SEMANAL', 2)).toBe('A cada 2 semanas');
    expect(describeFrequency('ANUAL', 3)).toBe('A cada 3 anos');
  });

  it('should describe the chosen weekdays', () => {
    const businessDays: Weekday[] = ['SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA'];

    expect(
      describeSchedule({ frequency: 'SEMANAL', interval: 1, weekdays: ['QUARTA', 'SABADO'] }),
    ).toBe('Toda semana · qua, sáb');
    expect(describeSchedule({ frequency: 'SEMANAL', interval: 3, weekdays: businessDays })).toBe(
      'A cada 3 semanas · seg a sex',
    );
    expect(describeSchedule({ frequency: 'MENSAL', interval: 1, weekdays: [] })).toBe('Todo mês');
  });

  it('should find the first chosen weekday, skipping the idle weeks', () => {
    expect(firstWeeklyDate('2026-12-03', 1, ['QUARTA', 'SABADO'])).toBe('2026-12-05');
    expect(firstWeeklyDate('2026-12-09', 1, ['SABADO', 'QUARTA'])).toBe('2026-12-09');
    expect(firstWeeklyDate('2026-12-17', 3, ['SEGUNDA'])).toBe('2027-01-04');
  });

  it('should count every weekday in the yearly cost', () => {
    expect(
      yearlyCost([
        buildRecurring({ amount: 30, frequency: 'SEMANAL', weekdays: ['QUARTA', 'SABADO'] }),
      ]),
    ).toBe(30 * 52 * 2);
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
