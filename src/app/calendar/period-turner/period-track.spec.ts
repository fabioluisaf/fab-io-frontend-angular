import { daySteps, headTo, MONTH_STEP, periodAt, stillAt, YEAR_STEP } from './period-track';

describe('period track', () => {
  it('should pass through every day of a short way', () => {
    const track = headTo(stillAt('2026-12-18', daySteps(1)), '2026-12-20');

    expect([0, 1, 2].map((slot) => periodAt(track, slot))).toEqual([
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    expect(track.goal).toBe(2);
  });

  it('should skip days only in the middle of a long way', () => {
    const track = headTo(stillAt('2027-12-20', daySteps(1)), '2026-12-20');

    expect(track.goal).toBe(-12);
    expect(periodAt(track, 1)).toBe('2027-12-21');
    expect(periodAt(track, -6)).toBe('2027-12-14');
    expect(periodAt(track, -7)).toBe('2026-12-25');
    expect(periodAt(track, track.goal)).toBe('2026-12-20');
    expect(periodAt(track, track.goal - 1)).toBe('2026-12-19');
  });

  it('should keep the cards in place when the way changes halfway', () => {
    const track = { ...headTo(stillAt('2026-12-18', daySteps(1)), '2026-12-20'), position: 1.25 };

    const changed = headTo(track, '2026-12-18');

    expect(changed.position).toBeCloseTo(0.25);
    expect(periodAt(changed, 0)).toBe('2026-12-19');
    expect(periodAt(changed, changed.goal)).toBe('2026-12-18');
  });

  it('should move a whole week per slot', () => {
    const track = headTo(stillAt('2026-12-06', daySteps(7)), '2026-12-20');

    expect(track.goal).toBe(2);
    expect(periodAt(track, 1)).toBe('2026-12-13');
    expect(periodAt(track, 2)).toBe('2026-12-20');
  });

  it('should move a whole month per slot, whatever its size', () => {
    const track = headTo(stillAt('2026-12', MONTH_STEP), '2027-03');

    expect(track.goal).toBe(3);
    expect([1, 2, 3].map((slot) => periodAt(track, slot))).toEqual([
      '2027-01',
      '2027-02',
      '2027-03',
    ]);
  });

  it('should skip months only in the middle of a long way', () => {
    const track = headTo(stillAt('2026-12', MONTH_STEP), '2024-12');

    expect(track.goal).toBe(-12);
    expect(periodAt(track, -6)).toBe('2026-06');
    expect(periodAt(track, -7)).toBe('2025-05');
    expect(periodAt(track, track.goal)).toBe('2024-12');
  });

  it('should move a whole year per slot', () => {
    const track = headTo(stillAt('2026', YEAR_STEP), '2023');

    expect(track.goal).toBe(-3);
    expect(periodAt(track, -1)).toBe('2025');
    expect(periodAt(track, track.goal)).toBe('2023');
  });
});
