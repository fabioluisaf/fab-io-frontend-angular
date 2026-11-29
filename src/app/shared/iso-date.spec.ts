import { isoDate, isoMonth, parseIsoDate } from './iso-date';

describe('iso dates', () => {
  it('should format local dates and months with two digits', () => {
    expect(isoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(isoMonth(2026, 3)).toBe('2026-03');
  });

  it('should read dates in the local time zone and months as their first day', () => {
    expect(parseIsoDate('2026-11-29')).toEqual(new Date(2026, 10, 29));
    expect(parseIsoDate('2026-11')).toEqual(new Date(2026, 10, 1));
  });
});
