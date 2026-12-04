import { dropIndex, shiftFor } from './drag-sort';

describe('drag sort', () => {
  const slots = [0, 60, 120, 180].map((top) => ({ top, height: 60 }));

  it('should drop where the dragged center passes the center of the other rows', () => {
    expect(dropIndex(slots, 0, 30)).toBe(0);
    expect(dropIndex(slots, 0, 95)).toBe(1);
    expect(dropIndex(slots, 0, 300)).toBe(3);
    expect(dropIndex(slots, 3, 10)).toBe(0);
    expect(dropIndex(slots, 2, 100)).toBe(2);
  });

  it('should shift the rows between the origin and the drop by the dragged height', () => {
    expect([0, 1, 2, 3].map((index) => shiftFor(index, 0, 2, 60))).toEqual([0, -60, -60, 0]);
    expect([0, 1, 2, 3].map((index) => shiftFor(index, 3, 1, 60))).toEqual([0, 60, 60, 0]);
    expect([0, 1, 2, 3].map((index) => shiftFor(index, 1, 1, 60))).toEqual([0, 0, 0, 0]);
  });
});
