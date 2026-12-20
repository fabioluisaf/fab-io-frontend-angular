import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  model,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { CurrentDay } from '../../core/current-day';
import { weekDistance } from '../../shared/day-distance';
import {
  CalendarDay,
  CalendarEntry,
  calendarWeek,
  DAYS_IN_WEEK,
  daysTotal,
  entriesByDate,
  periodTitle,
  weekStart,
} from '../calendar';
import { daySteps } from '../period-turner/period-track';
import { periodTime, PeriodTurner } from '../period-turner/period-turner';
import { PeriodTotal } from '../period-total/period-total';
import { TodayReturn } from '../today-return/today-return';

@Component({
  selector: 'app-week-deck',
  imports: [NgTemplateOutlet, PeriodTotal, TodayReturn],
  templateUrl: './week-deck.html',
  styleUrls: [
    '../period-turner/period-card.css',
    '../period-turner/side-deck.css',
    './week-deck.css',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeekDeck {
  private readonly deck = viewChild.required<ElementRef<HTMLElement>>('deck');

  private readonly locale = inject(LOCALE_ID);
  private readonly today = inject(CurrentDay).date;
  private readonly currentStart = computed(() => weekStart(this.today()));

  readonly entries = input.required<readonly CalendarEntry[]>();
  readonly lastDate = input.required<string>();
  readonly dayTemplate = input.required<TemplateRef<{ $implicit: CalendarDay }>>();
  readonly start = model.required<string>();

  protected readonly turner = new PeriodTurner({
    period: this.start,
    current: this.currentStart,
    lastDate: this.lastDate,
    step: daySteps(DAYS_IN_WEEK),
    slotsAround: 2,
    content: '.card.current',
    list: '.card.current .days',
  });
  private readonly byDate = computed(() => entriesByDate(this.entries()));
  protected readonly weeks = computed(() =>
    this.turner.slots().map(({ slot, period: start }) => {
      const days = calendarWeek(start, this.byDate());
      return {
        slot,
        start,
        days,
        title: periodTitle('week', start, this.locale),
        total: daysTotal(days),
        time: periodTime(start, this.currentStart()),
        distance: weekDistance(start, this.currentStart()),
      };
    }),
  );

  protected returnToToday(): void {
    this.deck().nativeElement.focus({ preventScroll: true });
    this.turner.returnToToday();
  }
}
