import { CurrencyPipe, DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
  model,
} from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { CurrentDay } from '../../core/current-day';
import { EditRequests } from '../../core/edit-requests';
import { Expense } from '../../expenses/expense';
import { PlanEntry } from '../../planning/plan';
import { ArrowShape } from '../../shared/arrow-shape/arrow-shape';
import { addDays, addMonths, lastDayOfMonth } from '../../shared/iso-date';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import {
  CalendarEntry,
  CalendarEntryState,
  CalendarView,
  firstDateOf,
  periodOf,
  periodTitle,
  UndatedEntries,
} from '../calendar';
import { dayAddition } from '../day-addition';
import { DayDeck } from '../day-deck/day-deck';
import { FittingEntries } from '../fitting-entries/fitting-entries';
import { MonthDeck } from '../month-deck/month-deck';
import { PeriodTotal } from '../period-total/period-total';
import { WeekDeck } from '../week-deck/week-deck';
import { YearDeck } from '../year-deck/year-deck';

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
  year: 24,
  month: 6,
  week: 6,
  day: 3,
};
const EXTENSION_EDGE_DAYS: Readonly<Record<CalendarView, number>> = {
  year: 800,
  month: 62,
  week: 56,
  day: 14,
};
const MONTH_DAY_ENTRIES = 3;

interface EntryGroup {
  title: string | null;
  start: number;
  entries: readonly CalendarEntry[];
}

@Component({
  selector: 'app-expense-calendar',
  imports: [
    ArrowShape,
    CurrencyPipe,
    DatePipe,
    DayDeck,
    FittingEntries,
    LucidePlus,
    MonthDeck,
    NgTemplateOutlet,
    PeriodTotal,
    SegmentedSelector,
    WeekDeck,
    YearDeck,
  ],
  templateUrl: './expense-calendar.html',
  styleUrls: ['./expense-calendar.css', './calendar-entries.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpenseCalendar {
  private readonly locale = inject(LOCALE_ID);
  private readonly editRequests = inject(EditRequests);

  readonly entries = input.required<readonly CalendarEntry[]>();
  readonly realized = input.required<readonly Expense[]>();
  readonly planned = input.required<readonly PlanEntry[]>();
  readonly undated = input<UndatedEntries>(new Map());
  readonly lastMonth = input.required<string>();
  readonly firstMonth = model.required<string>();
  readonly view = model.required<CalendarView>();
  readonly period = model.required<string>();

  protected readonly today = inject(CurrentDay).date;
  protected readonly viewOptions = VIEW_OPTIONS;
  protected readonly title = computed(() => periodTitle(this.view(), this.period(), this.locale));
  protected readonly lastDate = computed(() => lastDayOfMonth(this.lastMonth()));
  protected readonly lastYear = computed(() => this.lastMonth().slice(0, 4));
  protected readonly addition = dayAddition();
  protected readonly monthDayEntries = MONTH_DAY_ENTRIES;
  private lastShownDate = this.today();

  protected shownEntries(entries: readonly CalendarEntry[]): readonly CalendarEntry[] {
    return this.view() === 'week' ? entries : entries.slice(0, MONTH_DAY_ENTRIES);
  }

  protected entryGroups(entries: readonly CalendarEntry[]): EntryGroup[] {
    if (this.view() !== 'week') {
      return [{ title: null, start: 0, entries }];
    }
    const realized = entries.filter(({ state }) => state === 'realized');
    const planned = entries.filter(({ state }) => state !== 'realized');
    return [
      { title: null, start: 0, entries: realized },
      { title: 'Planejados', start: realized.length, entries: planned },
    ].filter((group) => group.entries.length > 0);
  }

  protected spokenDetails({ state, recurring }: CalendarEntry): string {
    return [STATE_LABELS[state], recurring ? 'recorrente' : ''].filter(Boolean).join(', ');
  }

  protected editUndated(key: string): void {
    const entry = this.planned().find((planned) => planned.key === key);
    if (entry?.kind === 'expense') {
      this.editRequests.editExpense(entry.expense);
    }
  }

  protected planUndated(month: string): void {
    this.editRequests.newUndatedPlan(month);
  }

  protected changeView(view: CalendarView): void {
    const current = this.period();
    const shown = [this.lastShownDate, this.today()].find(
      (date) => periodOf(this.view(), date) === current,
    );
    this.show(view, shown ?? firstDateOf(this.view(), current));
  }

  protected show(view: CalendarView, date: string): void {
    this.lastShownDate = date;
    this.view.set(view);
    this.turnTo(periodOf(view, date));
  }

  protected turnTo(period: string): void {
    const view = this.view();
    this.period.set(period);
    const edge = addDays(`${this.firstMonth()}-01`, EXTENSION_EDGE_DAYS[view]);
    if (firstDateOf(view, period) < edge) {
      this.firstMonth.update((month) => addMonths(month, -MONTHS_PER_EXTENSION[view]));
    }
  }
}
