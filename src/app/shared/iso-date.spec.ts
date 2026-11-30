import {
  addDays,
  addMonths,
  dayInMonth,
  daysBetween,
  isoDate,
  isoMonth,
  lastDayOfMonth,
  parseIsoDate,
} from './iso-date';

describe('iso dates', () => {
  it('should format local dates and months with two digits', () => {
    expect(isoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(isoMonth(2026, 3)).toBe('2026-03');
  });

  it('should read dates in the local time zone and months as their first day', () => {
    expect(parseIsoDate('2026-11-29')).toEqual(new Date(2026, 10, 29));
    expect(parseIsoDate('2026-11')).toEqual(new Date(2026, 10, 1));
  });

  it('should move across months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2026-11', 3)).toBe('2027-02');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(lastDayOfMonth('2028-02')).toBe('2028-02-29');
    expect(dayInMonth('2027-02', 31)).toBe('2027-02-28');
    expect(dayInMonth('2027-03', 5)).toBe('2027-03-05');
    expect(daysBetween('2026-11-29', '2026-12-02')).toBe(3);
  });
});
