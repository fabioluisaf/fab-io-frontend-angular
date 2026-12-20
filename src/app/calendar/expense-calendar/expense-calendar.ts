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
  viewChild,
} from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { CurrentDay } from '../../core/current-day';
import { EditRequests } from '../../core/edit-requests';
import { Expense } from '../../expenses/expense';
import { PlanEntry } from '../../planning/plan';
import { addDays, addMonths, lastDayOfMonth } from '../../shared/iso-date';
import { prefersReducedMotion } from '../../shared/reduced-motion';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import {
  CalendarEntry,
  CalendarEntryState,
  calendarMonths,
  CalendarView,
  calendarYears,
  firstDateOf,
  periodOf,
  periodTitle,
  UndatedEntries,
} from '../calendar';
import { dayAddition } from '../day-addition';
import { DayDeck } from '../day-deck/day-deck';
import { MonthDeck } from '../month-deck/month-deck';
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
const EXTENSION_EDGE_DAYS = { month: 62, week: 56, day: 14 };
const MONTH_DAY_ENTRIES = 3;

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
    LucidePlus,
    MonthDeck,
    NgTemplateOutlet,
    PeriodTotal,
    SegmentedSelector,
    WeekDeck,
    YearMonth,
  ],
  templateUrl: './expense-calendar.html',
  styleUrls: ['./expense-calendar.css', './calendar-entries.css'],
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
  readonly undated = input<UndatedEntries>(new Map());
  readonly lastMonth = input.required<string>();
  readonly firstMonth = model.required<string>();
  readonly view = model.required<CalendarView>();
  readonly period = model.required<string>();

  protected readonly today = inject(CurrentDay).date;
  protected readonly stateLabels = STATE_LABELS;
  protected readonly viewOptions = VIEW_OPTIONS;
  protected readonly inDeck = computed(() => this.view() !== 'year');
  protected readonly title = computed(() => periodTitle(this.view(), this.period(), this.locale));
  protected readonly months = computed(() =>
    calendarMonths(this.firstMonth(), this.lastMonth(), this.entries()),
  );
  protected readonly years = computed(() => calendarYears(this.months()));
  protected readonly lastDate = computed(() => lastDayOfMonth(this.lastMonth()));
  protected readonly addition = dayAddition();
  protected readonly monthDayEntries = MONTH_DAY_ENTRIES;
  private readonly editRequests = inject(EditRequests);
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
        if (this.view() === 'year') {
          this.scrollToPeriod('instant');
        }
      });
      observer.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected shownEntries(entries: readonly CalendarEntry[]): readonly CalendarEntry[] {
    return this.view() === 'week' ? entries : entries.slice(0, MONTH_DAY_ENTRIES);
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

  protected editUndated(key: string): void {
    const entry = this.planned().find((planned) => planned.key === key);
    if (entry?.kind === 'expense') {
      this.editRequests.editExpense(entry.expense);
    }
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
    if (view !== 'year') {
      this.turnTo(periodOf(view, date));
      return;
    }
    this.period.set(periodOf(view, date));
    afterNextRender(() => this.scrollToPeriod('instant'), { injector: this.injector });
  }

  protected turnTo(period: string): void {
    const view = this.view();
    if (view === 'year') {
      return;
    }
    this.period.set(period);
    const edge = addDays(`${this.firstMonth()}-01`, EXTENSION_EDGE_DAYS[view]);
    if (firstDateOf(view, period) < edge) {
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
}

function smoothBehavior(): ScrollBehavior {
  return prefersReducedMotion(window) ? 'instant' : 'smooth';
}
