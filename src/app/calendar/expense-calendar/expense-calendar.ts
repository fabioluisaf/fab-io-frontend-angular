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
import { LucideArrowLeft, LucideArrowRight } from '@lucide/angular';
import { Expense } from '../../expenses/expense';
import { PlanEntry } from '../../planning/plan';
import { addDays, addMonths, todayIsoDate } from '../../shared/iso-date';
import { prefersReducedMotion } from '../../shared/reduced-motion';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { withMember } from '../../shared/with-member';
import {
  CalendarEntry,
  calendarMonths,
  calendarTotal,
  CalendarView,
  calendarWeeks,
  calendarYears,
  firstDateOf,
  periodOf,
  periodTitle,
} from '../calendar';
import { DayExpenses } from '../day-expenses/day-expenses';
import { YearMonth } from '../year-month/year-month';

const VIEW_OPTIONS: readonly SelectorOption<CalendarView>[] = [
  { value: 'year', label: 'Ano' },
  { value: 'month', label: 'Mês' },
  { value: 'week', label: 'Semana' },
  { value: 'day', label: 'Dia' },
];
const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS_PER_EXTENSION: Readonly<Record<CalendarView, number>> = {
  year: 12,
  month: 6,
  week: 3,
  day: 3,
};
const EXTENSION_EDGE_PX = 400;
const DAYS_RENDERED_AROUND = 2;
const WHEEL_PAUSE_MS = 200;
const LIST_END_PAUSE_MS = 300;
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
    DayExpenses,
    LucideArrowLeft,
    LucideArrowRight,
    NgTemplateOutlet,
    SegmentedSelector,
    YearMonth,
  ],
  templateUrl: './expense-calendar.html',
  styleUrl: './expense-calendar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpenseCalendar {
  private readonly locale = inject(LOCALE_ID);
  private readonly injector = inject(Injector);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');

  readonly entries = input.required<readonly CalendarEntry[]>();
  readonly realized = input.required<readonly Expense[]>();
  readonly planned = input.required<readonly PlanEntry[]>();
  readonly lastMonth = input.required<string>();
  readonly firstMonth = model.required<string>();
  readonly view = model.required<CalendarView>();
  readonly period = model.required<string>();

  protected readonly today = todayIsoDate();
  protected readonly weekdays = WEEKDAYS;
  protected readonly viewOptions = VIEW_OPTIONS;
  protected readonly title = computed(() => periodTitle(this.view(), this.period(), this.locale));
  protected readonly dayTotal = computed(() =>
    this.view() === 'day' ? calendarTotal(this.entries(), this.period()) : null,
  );
  protected readonly todaySide = computed(() => {
    if (this.view() !== 'day' || this.period() === this.today) {
      return null;
    }
    return this.period() > this.today ? 'before' : 'after';
  });
  protected readonly months = computed(() =>
    calendarMonths(this.firstMonth(), this.lastMonth(), this.entries()),
  );
  protected readonly years = computed(() => calendarYears(this.months()));
  protected readonly weeks = computed(() =>
    calendarWeeks(this.firstMonth(), this.lastMonth(), this.entries()),
  );
  protected readonly dates = computed(() =>
    this.months().flatMap(({ days }) => days.map(({ date }) => date)),
  );
  protected readonly nearbyDates = computed(() => {
    if (this.view() !== 'day') {
      return [];
    }
    return Array.from({ length: 2 * DAYS_RENDERED_AROUND + 1 }, (_, index) =>
      addDays(this.period(), index - DAYS_RENDERED_AROUND),
    );
  });
  protected readonly lines = signal(MIN_LINES);
  protected readonly expandedDays = signal<ReadonlySet<string>>(new Set());
  private extending = false;
  private lastShownDate = this.today;
  private lastWheel = -Infinity;
  private lastListWheel = -Infinity;
  private wheelTarget = 0;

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
      observer.observe(this.scroller().nativeElement);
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
    const shown = [this.lastShownDate, this.today].find(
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
    this.period.set(periodOf(view, date));
    afterNextRender(() => this.scrollToPeriod('instant'), { injector: this.injector });
  }

  protected goToToday(): void {
    this.glideTo(periodOf(this.view(), this.today));
  }

  protected returnToToday(): void {
    this.scroller().nativeElement.focus({ preventScroll: true });
    this.goToToday();
  }

  protected glideTo(period: string): void {
    this.scrollToPeriod(smoothBehavior(), period);
  }

  protected onScroll(): void {
    const scroller = this.scroller().nativeElement;
    const sections = [...scroller.children] as HTMLElement[];
    const active = sections.find((section) =>
      this.view() === 'day'
        ? section.offsetLeft + section.offsetWidth > scroller.scrollLeft + scroller.clientWidth / 2
        : section.offsetTop + section.offsetHeight > scroller.scrollTop + scroller.clientHeight / 2,
    );
    const period = active?.dataset['period'];
    if (period) {
      this.period.set(period);
    }
    const position = this.view() === 'day' ? scroller.scrollLeft : scroller.scrollTop;
    if (!this.extending && position < EXTENSION_EDGE_PX) {
      this.extendBefore(scroller);
    }
  }

  protected onWheel(event: WheelEvent): void {
    const isVertical = Math.abs(event.deltaY) > Math.abs(event.deltaX);
    if (this.view() !== 'day' || event.ctrlKey || !isVertical) {
      return;
    }
    if (this.scrollsDay(event.deltaY)) {
      this.lastListWheel = event.timeStamp;
      return;
    }
    event.preventDefault();
    if (event.timeStamp - this.lastListWheel < LIST_END_PAUSE_MS) {
      this.lastListWheel = event.timeStamp;
      return;
    }
    const scroller = this.scroller().nativeElement;
    const continues = event.timeStamp - this.lastWheel < WHEEL_PAUSE_MS;
    const start = continues ? this.wheelTarget : scroller.scrollLeft;
    const end = scroller.scrollWidth - scroller.clientWidth;
    this.lastWheel = event.timeStamp;
    this.wheelTarget = Math.min(end, Math.max(0, start + event.deltaY));
    scroller.scrollTo({ left: this.wheelTarget, behavior: smoothBehavior() });
  }

  private scrollsDay(deltaY: number): boolean {
    const day = this.sectionOf(this.period());
    if (!day) {
      return false;
    }
    const room = deltaY > 0 ? day.scrollHeight - day.clientHeight - day.scrollTop : day.scrollTop;
    return room > 1 && day.matches(':hover');
  }

  private sectionOf(period: string): HTMLElement | null {
    return this.scroller().nativeElement.querySelector<HTMLElement>(`[data-period="${period}"]`);
  }

  private scrollToPeriod(behavior: ScrollBehavior, period = this.period()): void {
    const scroller = this.scroller().nativeElement;
    const section = this.sectionOf(period);
    if (section) {
      const sideSpace = (scroller.clientWidth - section.offsetWidth) / 2;
      scroller.scrollTo?.({
        top: section.offsetTop,
        left: section.offsetLeft - sideSpace,
        behavior,
      });
    }
  }

  private extendBefore(scroller: HTMLElement): void {
    const { scrollHeight, scrollWidth } = scroller;
    const months = MONTHS_PER_EXTENSION[this.view()];
    this.extending = true;
    this.firstMonth.update((month) => addMonths(month, -months));
    afterNextRender(
      () => {
        const addedWidth = scroller.scrollWidth - scrollWidth;
        scroller.scrollTop += scroller.scrollHeight - scrollHeight;
        scroller.scrollLeft += addedWidth;
        this.wheelTarget += addedWidth;
        this.extending = false;
      },
      { injector: this.injector },
    );
  }

  private measureLines(): void {
    const scroller = this.scroller().nativeElement;
    const unit = Number.parseFloat(getComputedStyle(scroller).fontSize);
    const available = Math.max(MIN_WEEK_REM, scroller.clientHeight / WEEKS_IN_VIEW / unit);
    const lines = Math.floor((available - DAY_HEADER_REM) / LINE_REM);
    this.lines.set(Math.max(MIN_LINES, lines || 0));
  }
}

function smoothBehavior(): ScrollBehavior {
  return prefersReducedMotion(window) ? 'instant' : 'smooth';
}
