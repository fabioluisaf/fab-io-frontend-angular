import { exponentialAverage } from './moving-average';

describe('exponentialAverage', () => {
  it('should start at the first value and weigh each new one by alpha', () => {
    const averages = exponentialAverage([10, 20, 10], 0.3);

    expect(averages[0]).toBe(10);
    expect(averages[1]).toBeCloseTo(13, 6);
    expect(averages[2]).toBeCloseTo(12.1, 6);
  });

  it('should have nothing to average without values', () => {
    expect(exponentialAverage([], 0.3)).toEqual([]);
  });
});
