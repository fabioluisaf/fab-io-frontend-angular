import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { CurrentDay } from '../../core/current-day';
import { Expense } from '../../expenses/expense';
import { PlanEntry } from '../../planning/plan';
import { dayDistance } from '../../shared/day-distance';
import { CalendarEntry, calendarTotal, CalendarTotal } from '../calendar';
import { DayExpenses } from '../day-expenses/day-expenses';
import { daySteps } from '../period-turner/period-track';
import { PeriodTime, periodTime, PeriodTurner } from '../period-turner/period-turner';
import { TodayReturn } from '../today-return/today-return';

interface DayCard {
  slot: number;
  date: string;
  total: CalendarTotal;
  time: PeriodTime;
  distance: string;
}

@Component({
  selector: 'app-day-deck',
  imports: [DayExpenses, TodayReturn],
  templateUrl: './day-deck.html',
  styleUrls: ['../period-turner/period-card.css', './day-deck.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DayDeck {
  private readonly deck = viewChild.required<ElementRef<HTMLElement>>('deck');

  private readonly today = inject(CurrentDay).date;

  readonly entries = input.required<readonly CalendarEntry[]>();
  readonly realized = input.required<readonly Expense[]>();
  readonly planned = input.required<readonly PlanEntry[]>();
  readonly lastDate = input.required<string>();
  readonly date = model.required<string>();

  protected readonly turner = new PeriodTurner({
    period: this.date,
    current: this.today,
    lastDate: this.lastDate,
    step: daySteps(1),
    slotsAround: 3,
    content: '.card.current',
    list: '.card.current .sheet',
  });
  protected readonly cards = computed(() => {
    const today = this.today();
    return this.turner.slots().map(({ slot, period: date }): DayCard => ({
      slot,
      date,
      total: calendarTotal(this.entries(), date),
      time: periodTime(date, today),
      distance: dayDistance(date, today),
    }));
  });

  protected returnToToday(): void {
    this.deck().nativeElement.focus({ preventScroll: true });
    this.turner.returnToToday();
  }
}
