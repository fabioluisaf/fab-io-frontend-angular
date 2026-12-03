import { TestBed } from '@angular/core/testing';
import { Stopwatch } from './stopwatch';

describe('Stopwatch', () => {
  let stopwatch: Stopwatch;

  beforeEach(() => {
    vi.useFakeTimers();
    stopwatch = TestBed.inject(Stopwatch);
  });

  afterEach(() => {
    stopwatch.reset();
    vi.useRealTimers();
  });

  it('should count while running and keep the time when paused', () => {
    stopwatch.start();
    vi.advanceTimersByTime(65_250);

    expect(stopwatch.display()).toBe('01:05.250');

    stopwatch.toggle();
    vi.advanceTimersByTime(10_000);

    expect(stopwatch.running()).toBe(false);
    expect(stopwatch.elapsedMs()).toBe(65_250);

    stopwatch.toggle();
    vi.advanceTimersByTime(5_000);

    expect(stopwatch.elapsedMs()).toBe(70_250);
  });

  it('should go back to zero and stop when reset', () => {
    stopwatch.start();
    vi.advanceTimersByTime(3_000);
    stopwatch.reset();
    vi.advanceTimersByTime(3_000);

    expect(stopwatch.running()).toBe(false);
    expect(stopwatch.display()).toBe('00:00.000');
  });
});
