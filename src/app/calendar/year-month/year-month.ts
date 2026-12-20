import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { CurrentDay } from '../../core/current-day';
import { CalendarMonth, calendarTotal } from '../calendar';

const HIGHEST_STRENGTH = 70;
const LOWEST_STRENGTH = 14;

@Component({
  selector: 'app-year-month',
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './year-month.html',
  styleUrl: './year-month.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class YearMonth {
  readonly month = input.required<CalendarMonth>();
  readonly opened = output<void>();

  protected readonly today = inject(CurrentDay).date;
  protected readonly nameFormat = computed(() =>
    this.month().month.endsWith('-01') ? "MMMM 'de' y" : 'MMMM',
  );
  protected readonly total = computed(() => {
    const { month, days } = this.month();
    return calendarTotal(
      days.flatMap(({ entries }) => entries),
      month,
    );
  });
  protected readonly days = computed(() => {
    const { days } = this.month();
    const highest = Math.max(1, ...days.map(({ total }) => total));
    return days.map(({ date, total }) => ({
      date,
      strength:
        total > 0
          ? LOWEST_STRENGTH + (HIGHEST_STRENGTH - LOWEST_STRENGTH) * Math.sqrt(total / highest)
          : 0,
    }));
  });
}
