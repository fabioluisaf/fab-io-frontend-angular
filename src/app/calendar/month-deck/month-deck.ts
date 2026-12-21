import { LucidePlus } from '@lucide/angular';
import { CurrencyPipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  model,
  output,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { CurrentDay } from '../../core/current-day';
import { monthDistance } from '../../shared/day-distance';
import {
  CalendarDay,
  CalendarEntry,
  calendarMonth,
  daysTotal,
  entriesByDate,
  periodTitle,
  UndatedEntries,
  WEEKDAYS,
} from '../calendar';
import { uniqueId } from '../../shared/unique-id';
import { MONTH_STEP } from '../period-turner/period-track';
import { periodTime, PeriodTurner } from '../period-turner/period-turner';
import { PeriodTotal } from '../period-total/period-total';
import { TodayReturn } from '../today-return/today-return';

export interface MonthDayContext {
  $implicit: CalendarDay;
  column: number | null;
}

@Component({
  selector: 'app-month-deck',
  imports: [CurrencyPipe, LucidePlus, NgTemplateOutlet, PeriodTotal, TodayReturn],
  templateUrl: './month-deck.html',
  styleUrls: [
    '../period-turner/period-card.css',
    '../period-turner/side-deck.css',
    './month-deck.css',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthDeck {
  private readonly deck = viewChild.required<ElementRef<HTMLElement>>('deck');

  private readonly locale = inject(LOCALE_ID);
  private readonly today = inject(CurrentDay).date;
  private readonly currentMonth = computed(() => this.today().slice(0, 7));

  readonly entries = input.required<readonly CalendarEntry[]>();
  readonly lastMonth = input.required<string>();
  readonly dayTemplate = input.required<TemplateRef<MonthDayContext>>();
  readonly month = model.required<string>();
  readonly undated = input<UndatedEntries>(new Map());
  readonly undatedOpened = output<string>();
  readonly plansUndated = input(false);
  readonly undatedPlanned = output<string>();

  protected readonly weekdays = WEEKDAYS;
  protected readonly undatedId = uniqueId('sem-data');
  protected readonly turner = new PeriodTurner({
    period: this.month,
    current: this.currentMonth,
    lastDate: this.lastMonth,
    step: MONTH_STEP,
    slotsAround: 2,
    content: '.card.current',
    list: '.card.current .days',
  });
  private readonly byDate = computed(() => entriesByDate(this.entries()));
  protected readonly months = computed(() =>
    this.turner.slots().map(({ slot, period: month }) => {
      const block = calendarMonth(month, this.byDate());
      const undated = this.undated().get(month) ?? [];
      return {
        ...block,
        slot,
        undated,
        undatedTotal: daysTotal([], undated),
        title: periodTitle('month', month, this.locale),
        total: daysTotal(block.days, undated),
        time: periodTime(month, this.currentMonth()),
        distance: monthDistance(month, this.currentMonth()),
      };
    }),
  );

  protected openUndated(key: string, list: HTMLElement): void {
    list.hidePopover();
    this.undatedOpened.emit(key);
  }

  protected returnToToday(): void {
    this.deck().nativeElement.focus({ preventScroll: true });
    this.turner.returnToToday();
  }
}
