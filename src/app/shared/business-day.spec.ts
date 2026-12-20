import { isBusinessDay, nextBusinessDay } from './business-day';

describe('business day', () => {
  it.each([
    ['2027-01-18', '2027-01-18'],
    ['2027-01-16', '2027-01-18'],
    ['2027-01-17', '2027-01-18'],
    ['2026-12-25', '2026-12-28'],
    ['2027-01-01', '2027-01-04'],
    ['2027-02-08', '2027-02-10'],
    ['2027-03-26', '2027-03-29'],
    ['2027-05-27', '2027-05-28'],
    ['2026-11-20', '2026-11-23'],
  ])('should move the due date %s to %s', (date, expected) => {
    expect(nextBusinessDay(date)).toBe(expected);
  });

  it('should know Easter-based holidays of other years', () => {
    expect(isBusinessDay('2026-04-03')).toBe(false);
    expect(isBusinessDay('2026-02-17')).toBe(false);
    expect(isBusinessDay('2026-06-04')).toBe(false);
    expect(isBusinessDay('2026-06-05')).toBe(true);
  });
});
