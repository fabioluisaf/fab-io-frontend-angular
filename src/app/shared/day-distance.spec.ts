import { dayDistance } from './day-distance';

describe('dayDistance', () => {
  it.each([
    ['2026-12-20', 'Hoje'],
    ['2026-12-21', 'Amanhã'],
    ['2026-12-19', 'Ontem'],
    ['2026-12-26', 'Em 6 dias'],
    ['2026-12-27', 'Em 1 semana'],
    ['2026-12-30', 'Em 1 semana e 3 dias'],
    ['2026-12-10', 'Há 1 semana e 3 dias'],
    ['2026-12-06', 'Há 2 semanas'],
    ['2027-01-19', 'Em 4 semanas e 2 dias'],
    ['2027-01-20', 'Em 1 mês'],
    ['2026-11-18', 'Há 1 mês e 2 dias'],
    ['2027-03-06', 'Em 2 meses e 2 semanas'],
    ['2025-12-20', 'Há 1 ano'],
    ['2028-12-23', 'Em 2 anos e 3 dias'],
    ['2025-09-01', 'Há 1 ano e 3 meses'],
  ])('should describe %s as "%s"', (date, expected) => {
    expect(dayDistance(date, '2026-12-20')).toBe(expected);
  });

  it('should count a month up to the last day of a shorter month', () => {
    expect(dayDistance('2027-02-28', '2027-01-31')).toBe('Em 1 mês');
    expect(dayDistance('2027-03-01', '2027-01-31')).toBe('Em 1 mês e 1 dia');
  });
});
