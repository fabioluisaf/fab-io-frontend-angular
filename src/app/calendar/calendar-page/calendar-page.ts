import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  LOCALE_ID,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { CurrentDay } from '../../core/current-day';
import { DataChanges } from '../../core/data-changes';
import { ExpenseListSelection } from '../../expenses/expense-list-selection';
import { ExpensesApi } from '../../expenses/expenses-api';
import { SelectionTotal } from '../../expenses/selection-total/selection-total';
import { OpenInvoice } from '../../invoices/open-invoice';
import { InvoiceStrip } from '../../invoices/invoice-strip/invoice-strip';
import { OpenInvoiceCard } from '../../invoices/open-invoice-card/open-invoice-card';
import { planEntries } from '../../planning/plan';
import { PlannedStore } from '../../planning/planned-store';
import { joinPending } from '../../recurring/recurring';
import { RecurringApi } from '../../recurring/recurring-api';
import { RecurringStore } from '../../recurring/recurring-store';
import { addMonths } from '../../shared/iso-date';
import { mediaMatches } from '../../shared/media-matches';
import { onChange } from '../../shared/on-change';
import { lastLoadedValue } from '../../shared/resource-value';
import {
  calendarEntries,
  calendarTotal,
  CalendarView,
  periodTitle,
  totalPeriod,
  undatedEntries,
} from '../calendar';
import { ExpenseCalendar } from '../expense-calendar/expense-calendar';

const MONTHS_BEFORE = 3;
const YEARS_OF_PENDING = 9;
const SUMMARY_QUERY = '(min-width: 80rem)';

@Component({
  selector: 'app-calendar-page',
  imports: [CurrencyPipe, ExpenseCalendar, InvoiceStrip, OpenInvoiceCard, SelectionTotal],
  templateUrl: './calendar-page.html',
  styleUrl: './calendar-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [OpenInvoice, ExpenseListSelection],
})
export class CalendarPage {
  private readonly locale = inject(LOCALE_ID);
  private readonly expensesApi = inject(ExpensesApi);
  private readonly recurringApi = inject(RecurringApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly recurringStore = inject(RecurringStore);
  private readonly plannedStore = inject(PlannedStore);
  private readonly today = inject(CurrentDay).date;

  protected readonly selection = inject(ExpenseListSelection);
  protected readonly showSummary = mediaMatches(SUMMARY_QUERY);
  protected readonly view = signal<CalendarView>('month');
  protected readonly period = signal(this.today().slice(0, 7));
  protected readonly firstMonth = signal(addMonths(this.today(), -MONTHS_BEFORE));
  protected readonly lastMonth = `${Number(this.today().slice(0, 4)) + 1}-12`;

  private readonly realized = rxResource({
    params: () => ({ since: `${this.firstMonth()}-01`, version: this.dataChanges.expenses() }),
    stream: ({ params }) => this.expensesApi.listRealizedSince(params.since),
  });
  private readonly shownRealized = lastLoadedValue(this.realized);
  private readonly pending = rxResource({
    params: () => ({
      recurring: this.dataChanges.recurring(),
      expenses: this.dataChanges.expenses(),
    }),
    stream: () => {
      const lastYear = Number(this.lastMonth.slice(0, 4));
      return this.recurringApi.listPending(
        `${lastYear - YEARS_OF_PENDING + 1}-01-01`,
        `${lastYear}-12-31`,
      );
    },
  });
  private readonly shownPending = lastLoadedValue(this.pending);

  protected readonly loaded = computed(
    () =>
      this.shownRealized() !== undefined &&
      this.shownPending() !== undefined &&
      this.recurringStore.loaded() &&
      this.plannedStore.loaded(),
  );
  protected readonly failed = computed(
    () =>
      this.realized.status() === 'error' ||
      this.pending.status() === 'error' ||
      this.recurringStore.failed() ||
      this.plannedStore.failed(),
  );
  protected readonly realizedExpenses = computed(() => this.shownRealized() ?? []);
  protected readonly planned = computed(() =>
    planEntries(
      this.plannedStore.expenses(),
      joinPending(this.recurringStore.recurring(), this.shownPending() ?? []),
    ),
  );
  protected readonly entries = computed(() =>
    calendarEntries(this.realizedExpenses(), this.planned(), this.today()),
  );
  protected readonly undated = computed(() => undatedEntries(this.planned()));
  private readonly totalPeriod = computed(() => totalPeriod(this.view(), this.period()));
  protected readonly total = computed(() =>
    calendarTotal(this.entries(), this.totalPeriod(), this.undated()),
  );
  protected readonly totalTitle = computed(() =>
    periodTitle(
      this.view() === 'year' ? 'year' : 'month',
      this.totalPeriod(),
      this.locale,
    ).toLowerCase(),
  );

  constructor() {
    onChange(this.dataChanges.expenses, () => this.selection.clear());
  }

  protected reload(): void {
    this.realized.reload();
    this.pending.reload();
    this.recurringStore.reload();
    this.plannedStore.reload();
  }
}
