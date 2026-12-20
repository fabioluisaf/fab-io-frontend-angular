import { CurrencyPipe, DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  LOCALE_ID,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { CurrentDay } from '../../core/current-day';
import { Expense } from '../../expenses/expense';
import { PlanEntry } from '../../planning/plan';
import { addDays, addMonths, lastDayOfMonth } from '../../shared/iso-date';
import { prefersReducedMotion } from '../../shared/reduced-motion';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { withMember } from '../../shared/with-member';
import {
  CalendarEntry,
  CalendarEntryState,
  calendarMonths,
  CalendarView,
  calendarYears,
  firstDateOf,
  periodOf,
  periodTitle,
  WEEKDAYS,
} from '../calendar';
import { DayDeck } from '../day-deck/day-deck';
import { PeriodTotal } from '../period-total/period-total';
import { WeekDeck } from '../week-deck/week-deck';
import { YearMonth } from '../year-month/year-month';

const VIEW_OPTIONS: readonly SelectorOption<CalendarView>[] = [
  { value: 'year', label: 'Ano' },
  { value: 'month', label: 'Mês' },
  { value: 'week', label: 'Semana' },
  { value: 'day', label: 'Dia' },
];
const STATE_LABELS: Readonly<Record<CalendarEntryState, string>> = {
  realized: '',
  planned: 'planejado',
  today: 'planejado para hoje',
  late: 'atrasado',
};
const MONTHS_PER_EXTENSION: Readonly<Record<CalendarView, number>> = {
  year: 12,
  month: 6,
  week: 6,
  day: 3,
};
const EXTENSION_EDGE_PX = 400;
const EXTENSION_EDGE_DAYS = { week: 56, day: 14 };
const WEEKS_IN_VIEW = 6;
const MIN_WEEK_REM = 8.5;
const MIN_LINES = 3;
const DAY_HEADER_REM = 2.5;
const LINE_REM = 1.5;

interface EntryGroup {
  title: string | null;
  entries: readonly CalendarEntry[];
}

@Component({
  selector: 'app-expense-calendar',
  imports: [
    CurrencyPipe,
    DatePipe,
    DayDeck,
    NgTemplateOutlet,
    PeriodTotal,
    SegmentedSelector,
    WeekDeck,
    YearMonth,
  ],
  templateUrl: './expense-calendar.html',
  styleUrl: './expense-calendar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.in-deck]': 'inDeck()' },
})
export class ExpenseCalendar {
  private readonly locale = inject(LOCALE_ID);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  readonly entries = input.required<readonly CalendarEntry[]>();
  readonly realized = input.required<readonly Expense[]>();
  readonly planned = input.required<readonly PlanEntry[]>();
  readonly lastMonth = input.required<string>();
  readonly firstMonth = model.required<string>();
  readonly view = model.required<CalendarView>();
  readonly period = model.required<string>();

  protected readonly today = inject(CurrentDay).date;
  protected readonly weekdays = WEEKDAYS;
  protected readonly stateLabels = STATE_LABELS;
  protected readonly viewOptions = VIEW_OPTIONS;
  protected readonly inDeck = computed(() => this.view() === 'day' || this.view() === 'week');
  protected readonly title = computed(() => periodTitle(this.view(), this.period(), this.locale));
  protected readonly months = computed(() =>
    calendarMonths(this.firstMonth(), this.lastMonth(), this.entries()),
  );
  protected readonly years = computed(() => calendarYears(this.months()));
  protected readonly lastDate = computed(() => lastDayOfMonth(this.lastMonth()));
  protected readonly lines = signal(MIN_LINES);
  protected readonly expandedDays = signal<ReadonlySet<string>>(new Set());
  private extending = false;
  private lastShownDate = this.today();

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      this.scrollToPeriod('instant');
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() => {
        this.measureLines();
        if (this.view() !== 'month') {
          this.scrollToPeriod('instant');
        }
      });
      observer.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected shownEntries(date: string, entries: readonly CalendarEntry[]) {
    const showsAll = this.view() === 'week' || this.expandedDays().has(date);
    return showsAll || entries.length <= this.lines()
      ? entries
      : entries.slice(0, this.lines() - 1);
  }

  protected entryGroups(entries: readonly CalendarEntry[]): EntryGroup[] {
    if (this.view() !== 'week') {
      return [{ title: null, entries }];
    }
    return [
      { title: null, entries: entries.filter(({ state }) => state === 'realized') },
      { title: 'Planejados', entries: entries.filter(({ state }) => state !== 'realized') },
    ].filter((group) => group.entries.length > 0);
  }

  protected toggleDay(date: string): void {
    this.expandedDays.update((days) => withMember(days, date, !days.has(date)));
  }

  protected changeView(view: CalendarView): void {
    const current = this.period();
    const shown = [this.lastShownDate, this.today()].find(
      (date) => periodOf(this.view(), date) === current,
    );
    this.show(view, shown ?? firstDateOf(this.view(), current));
  }

  protected show(view: CalendarView, date: string): void {
    if (view === 'year') {
      const firstYear = Number(this.firstMonth().slice(0, 4));
      const year = Math.min(firstYear, Number(date.slice(0, 4)) - 1);
      this.firstMonth.set(`${year}-01`);
    }
    this.lastShownDate = date;
    this.view.set(view);
    if (view === 'day' || view === 'week') {
      this.turnTo(periodOf(view, date));
      return;
    }
    this.period.set(periodOf(view, date));
    afterNextRender(
      () => {
        this.measureLines();
        this.scrollToPeriod('instant');
      },
      { injector: this.injector },
    );
  }

  protected turnTo(period: string): void {
    const view = this.view() === 'week' ? 'week' : 'day';
    this.period.set(period);
    if (period < addDays(`${this.firstMonth()}-01`, EXTENSION_EDGE_DAYS[view])) {
      this.firstMonth.update((month) => addMonths(month, -MONTHS_PER_EXTENSION[view]));
    }
  }

  protected goToToday(): void {
    this.scrollToPeriod(smoothBehavior(), periodOf(this.view(), this.today()));
  }

  protected onScroll(): void {
    const scroller = this.scroller()?.nativeElement;
    if (!scroller) {
      return;
    }
    const sections = [...scroller.children] as HTMLElement[];
    const middle = scroller.scrollTop + scroller.clientHeight / 2;
    const active = sections.find((section) => section.offsetTop + section.offsetHeight > middle);
    const period = active?.dataset['period'];
    if (period) {
      this.period.set(period);
    }
    if (!this.extending && scroller.scrollTop < EXTENSION_EDGE_PX) {
      this.extendBefore(scroller);
    }
  }

  private scrollToPeriod(behavior: ScrollBehavior, period = this.period()): void {
    const scroller = this.scroller()?.nativeElement;
    const section = scroller?.querySelector<HTMLElement>(`[data-period="${period}"]`);
    if (section) {
      scroller?.scrollTo?.({ top: section.offsetTop, behavior });
    }
  }

  private extendBefore(scroller: HTMLElement): void {
    const { scrollHeight } = scroller;
    const months = MONTHS_PER_EXTENSION[this.view()];
    this.extending = true;
    this.firstMonth.update((month) => addMonths(month, -months));
    afterNextRender(
      () => {
        scroller.scrollTop += scroller.scrollHeight - scrollHeight;
        this.extending = false;
      },
      { injector: this.injector },
    );
  }

  private measureLines(): void {
    const scroller = this.scroller()?.nativeElement;
    if (!scroller) {
      return;
    }
    const unit = Number.parseFloat(getComputedStyle(scroller).fontSize);
    const available = Math.max(MIN_WEEK_REM, scroller.clientHeight / WEEKS_IN_VIEW / unit);
    const lines = Math.floor((available - DAY_HEADER_REM) / LINE_REM);
    this.lines.set(Math.max(MIN_LINES, lines || 0));
  }
}

function smoothBehavior(): ScrollBehavior {
  return prefersReducedMotion(window) ? 'instant' : 'smooth';
}
