import { TestBed } from '@angular/core/testing';
import { CurrentDay } from './current-day';

describe('CurrentDay', () => {
  afterEach(() => vi.useRealTimers());

  it('should follow the system date when the day turns with the app open', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 20, 23, 59, 50));
    const day = TestBed.inject(CurrentDay);
    expect(day.date()).toBe('2026-12-20');

    vi.advanceTimersByTime(60_000);

    expect(day.date()).toBe('2026-12-21');
  });
});
