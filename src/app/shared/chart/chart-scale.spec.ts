import { linearScale, monthTicks, nearest, niceTicks } from './chart-scale';

describe('chart scale', () => {
  it('should pick round ticks that cover the values', () => {
    expect(niceTicks(8.2, 14.2)).toEqual([8, 10, 12, 14, 16]);
    expect(niceTicks(0, 780)).toEqual([0, 200, 400, 600, 800]);
    expect(niceTicks(3.54, 6.77)).toEqual([3, 4, 5, 6, 7]);
    expect(niceTicks(0, 0.7)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
  });

  it('should still have a range when every value is the same', () => {
    expect(niceTicks(5, 5)).toEqual([4, 6]);
    expect(niceTicks(0, 0)).toEqual([0, 0.25]);
  });

  it('should map a value from one range to another', () => {
    const scale = linearScale([0, 10], [100, 200]);
    const inverted = linearScale([0, 10], [200, 100]);

    expect(scale(0)).toBe(100);
    expect(scale(2.5)).toBe(125);
    expect(inverted(10)).toBe(100);
    expect(linearScale([4, 4], [100, 200])(4)).toBe(150);
  });

  it('should mark the months inside a period, thinning the long ones', () => {
    const time = (year: number, month: number, day = 1) => new Date(year, month - 1, day).getTime();

    expect(monthTicks(time(2026, 1, 10), time(2026, 4, 20))).toEqual([
      time(2026, 2),
      time(2026, 3),
      time(2026, 4),
    ]);
    expect(monthTicks(time(2026, 1), time(2026, 12, 7))).toEqual([
      time(2026, 1),
      time(2026, 3),
      time(2026, 5),
      time(2026, 7),
      time(2026, 9),
      time(2026, 11),
    ]);
    expect(monthTicks(time(2023, 11, 10), time(2026, 12, 7))).toEqual([
      time(2024, 1),
      time(2024, 7),
      time(2025, 1),
      time(2025, 7),
      time(2026, 1),
      time(2026, 7),
    ]);
  });

  it('should find the value closest to a target', () => {
    expect(nearest([10, 20, 40], 28)).toBe(20);
    expect(nearest([10, 20, 40], 31)).toBe(40);
    expect(nearest([], 5)).toBeNull();
  });
});
