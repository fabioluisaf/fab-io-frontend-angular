import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { CurrentDay } from '../../core/current-day';
import { yearDistance } from '../../shared/day-distance';
import { isoMonth } from '../../shared/iso-date';
import {
  CalendarEntry,
  calendarMonth,
  calendarTotal,
  entriesByDate,
  UndatedEntries,
} from '../calendar';
import { YEAR_STEP } from '../period-turner/period-track';
import { periodTime, PeriodTurner } from '../period-turner/period-turner';
import { PeriodTotal } from '../period-total/period-total';
import { TodayReturn } from '../today-return/today-return';
import { YearMonth } from '../year-month/year-month';

const MONTHS_IN_YEAR = 12;

@Component({
  selector: 'app-year-deck',
  imports: [PeriodTotal, TodayReturn, YearMonth],
  templateUrl: './year-deck.html',
  styleUrls: [
    '../period-turner/period-card.css',
    '../period-turner/side-deck.css',
    './year-deck.css',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class YearDeck {
  private readonly deck = viewChild.required<ElementRef<HTMLElement>>('deck');

  private readonly today = inject(CurrentDay).date;
  private readonly currentYear = computed(() => this.today().slice(0, 4));

  readonly entries = input.required<readonly CalendarEntry[]>();
  readonly undated = input<UndatedEntries>(new Map());
  readonly lastYear = input.required<string>();
  readonly year = model.required<string>();
  readonly monthOpened = output<string>();

  protected readonly turner = new PeriodTurner({
    period: this.year,
    current: this.currentYear,
    lastDate: this.lastYear,
    step: YEAR_STEP,
    slotsAround: 2,
    content: '.card.current',
    list: '.card.current .months',
  });
  private readonly byDate = computed(() => entriesByDate(this.entries()));
  protected readonly years = computed(() =>
    this.turner.slots().map(({ slot, period: year }) => ({
      slot,
      year,
      months: Array.from({ length: MONTHS_IN_YEAR }, (_, index) =>
        calendarMonth(isoMonth(Number(year), index + 1), this.byDate()),
      ),
      total: calendarTotal(this.entries(), year, this.undated()),
      time: periodTime(year, this.currentYear()),
      distance: yearDistance(year, this.currentYear()),
    })),
  );

  protected returnToToday(): void {
    this.deck().nativeElement.focus({ preventScroll: true });
    this.turner.returnToToday();
  }
}
