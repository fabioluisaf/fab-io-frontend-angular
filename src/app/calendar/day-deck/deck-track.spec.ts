import { dateAt, headTo, stillAt } from './deck-track';

describe('deck track', () => {
  it('should pass through every day of a short way', () => {
    const track = headTo(stillAt('2026-12-18'), '2026-12-20');

    expect([0, 1, 2].map((slot) => dateAt(track, slot))).toEqual([
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    expect(track.goal).toBe(2);
  });

  it('should skip days only in the middle of a long way', () => {
    const track = headTo(stillAt('2027-12-20'), '2026-12-20');

    expect(track.goal).toBe(-12);
    expect(dateAt(track, 1)).toBe('2027-12-21');
    expect(dateAt(track, -6)).toBe('2027-12-14');
    expect(dateAt(track, -7)).toBe('2026-12-25');
    expect(dateAt(track, track.goal)).toBe('2026-12-20');
    expect(dateAt(track, track.goal - 1)).toBe('2026-12-19');
  });

  it('should keep the cards in place when the way changes halfway', () => {
    const track = { ...headTo(stillAt('2026-12-18'), '2026-12-20'), position: 1.25 };

    const changed = headTo(track, '2026-12-18');

    expect(changed.position).toBeCloseTo(0.25);
    expect(dateAt(changed, 0)).toBe('2026-12-19');
    expect(dateAt(changed, changed.goal)).toBe('2026-12-18');
  });
});
