import { CurrencyPipe, DatePipe, formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  LOCALE_ID,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  LucideCalendarDays,
  LucideChevronDown,
  LucideLayers,
  LucidePlus,
  LucideSparkles,
} from '@lucide/angular';
import { tap } from 'rxjs';
import { BrowserStorage } from '../../core/browser-storage';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import { DayLabelPipe } from '../../expenses/day-label-pipe';
import { deleteConfirmation } from '../../expenses/delete-confirmation';
import { Expense } from '../../expenses/expense';
import { ExpenseCard } from '../../expenses/expense-card/expense-card';
import { ExpensesApi } from '../../expenses/expenses-api';
import { realizeConfirmation } from '../../expenses/realize-confirmation';
import { formatMonthTitle } from '../../expenses/timeline';
import { PendingOccurrenceCard } from '../../recurring/pending-occurrence-card/pending-occurrence-card';
import {
  describeFrequency,
  joinPending,
  needsAttention,
  Recurring,
  RecurringSuggestion,
  yearlyCost,
} from '../../recurring/recurring';
import { RecurringApi } from '../../recurring/recurring-api';
import { RecurringCard } from '../../recurring/recurring-card/recurring-card';
import { RecurringStore } from '../../recurring/recurring-store';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { addDays, addMonths, lastDayOfMonth, todayIsoDate } from '../../shared/iso-date';
import { lastLoadedValue } from '../../shared/resource-value';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { planEntries, planGroups, planMonths, totalUntil } from '../plan';
import { PlannedStore } from '../planned-store';

const DISMISSED_KEY = 'sugestoes-recorrentes-dispensadas';
const YEARS_OF_PENDING = 9;
const MONTHS_AHEAD = 12;
const UPCOMING_DAYS = 30;
const VIEW_KEY = 'visao-dos-planejados';

type PlannedView = 'date' | 'group';

function parseDismissed(text: string | null): string[] {
  try {
    const stored: unknown = JSON.parse(text ?? '[]');
    return Array.isArray(stored) ? stored.filter((name) => typeof name === 'string') : [];
  } catch {
    return [];
  }
}

@Component({
  selector: 'app-planned-panel',
  imports: [
    ConfirmDialog,
    CurrencyPipe,
    DatePipe,
    DayLabelPipe,
    ExpenseCard,
    LucideCalendarDays,
    LucideChevronDown,
    LucideLayers,
    LucidePlus,
    LucideSparkles,
    PendingOccurrenceCard,
    RecurringCard,
    SegmentedSelector,
  ],
  templateUrl: './planned-panel.html',
  styleUrl: './planned-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannedPanel {
  private readonly api = inject(RecurringApi);
  private readonly expensesApi = inject(ExpensesApi);
  private readonly locale = inject(LOCALE_ID);
  private readonly storage = inject(BrowserStorage);
  private readonly dataChanges = inject(DataChanges);
  protected readonly editRequests = inject(EditRequests);
  protected readonly recurringStore = inject(RecurringStore);
  protected readonly plannedStore = inject(PlannedStore);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly today = todayIsoDate();

  protected readonly describeFrequency = describeFrequency;
  protected readonly views: SelectorOption<PlannedView>[] = [
    { value: 'date', label: 'Por data' },
    { value: 'group', label: 'Por grupo' },
  ];
  protected readonly view = signal<PlannedView>(
    this.storage.get(VIEW_KEY) === 'group' ? 'group' : 'date',
  );
  private readonly toggled = signal<ReadonlyMap<string, boolean>>(new Map());
  protected readonly monthly = computed(() => yearlyCost(this.recurringStore.recurring()) / 12);

  private readonly versions = computed(() => ({
    recurring: this.dataChanges.recurring(),
    expenses: this.dataChanges.expenses(),
  }));
  private readonly pendingDates = rxResource({
    params: () => this.versions(),
    stream: () =>
      this.api.listPending(
        `${addMonths(this.today.slice(0, 7), -12 * YEARS_OF_PENDING)}-01`,
        lastDayOfMonth(addMonths(this.today.slice(0, 7), MONTHS_AHEAD - 1)),
      ),
  });
  private readonly shownPending = lastLoadedValue(this.pendingDates);
  private readonly occurrences = computed(() =>
    joinPending(this.recurringStore.recurring(), this.shownPending() ?? []),
  );
  protected readonly pending = computed(() =>
    this.occurrences().filter((occurrence) => needsAttention(occurrence, this.today)),
  );
  private readonly entries = computed(() =>
    planEntries(this.plannedStore.expenses(), this.occurrences()),
  );
  protected readonly upcomingTotal = computed(() =>
    totalUntil(this.entries(), addDays(this.today, UPCOMING_DAYS)),
  );
  protected readonly upcomingEstimated = computed(() =>
    this.entries().some(
      ({ estimated, reference }) => estimated && reference <= addDays(this.today, UPCOMING_DAYS),
    ),
  );
  protected readonly months = computed(() =>
    planMonths(this.entries()).map((month, index) => ({
      ...month,
      id: `mes-${month.month}`,
      title: formatMonthTitle(`${month.month}-01`, this.locale),
      startsOpen: index === 0,
    })),
  );
  protected readonly groups = computed(() =>
    planGroups(this.recurringStore.recurring(), this.plannedStore.expenses()).map((group) => ({
      ...group,
      id: `grupo-${group.name ?? ''}`,
      title: group.name ?? 'Sem grupo',
      count: group.recurring.length + group.expenses.length,
    })),
  );
  protected readonly loaded = computed(
    () => this.recurringStore.loaded() && this.plannedStore.loaded(),
  );
  protected readonly failed = computed(
    () =>
      this.recurringStore.failed() ||
      this.plannedStore.failed() ||
      this.pendingDates.status() === 'error',
  );

  private readonly dismissed = signal<readonly string[]>(
    parseDismissed(this.storage.get(DISMISSED_KEY)),
  );
  private readonly suggestionsResource = rxResource({
    params: () => this.versions(),
    stream: () => this.api.listSuggestions(),
  });
  private readonly shownSuggestions = lastLoadedValue(this.suggestionsResource);
  protected readonly suggestions = computed(() =>
    (this.shownSuggestions() ?? []).filter(({ name }) => !this.dismissed().includes(name)),
  );

  protected changeView(view: PlannedView): void {
    this.view.set(view);
    this.storage.set(VIEW_KEY, view);
  }

  protected isOpen(id: string, startsOpen: boolean): boolean {
    return this.toggled().get(id) ?? startsOpen;
  }

  protected onToggle(id: string, startsOpen: boolean, event: Event): void {
    const { open } = event.target as HTMLDetailsElement;
    if (open !== this.isOpen(id, startsOpen)) {
      this.toggled.update((toggled) => new Map(toggled).set(id, open));
    }
  }

  protected onceLabel({ date, invoiceDueDate }: Expense): string {
    if (date) {
      return `Uma vez · ${formatDate(`${date}T00:00`, 'dd/MM/y', this.locale)}`;
    }
    return invoiceDueDate
      ? `Uma vez · sem data, fatura de ${formatDate(`${invoiceDueDate}T00:00`, 'MM/y', this.locale)}`
      : 'Uma vez · sem data';
  }

  protected reload(): void {
    this.recurringStore.reload();
    this.plannedStore.reload();
    this.pendingDates.reload();
  }

  protected confirmRealize(expense: Expense): void {
    this.confirmDialog().open(
      realizeConfirmation(expense, this.locale, () =>
        this.expensesApi
          .realize(expense, todayIsoDate())
          .pipe(tap(() => this.dataChanges.expenseSaved())),
      ),
    );
  }

  protected confirmDeleteExpense(expense: Expense): void {
    this.confirmDialog().open(
      deleteConfirmation(expense, () =>
        this.expensesApi.delete(expense).pipe(tap(() => this.dataChanges.expenseSaved())),
      ),
    );
  }

  protected dismiss({ name }: RecurringSuggestion): void {
    this.dismissed.update((names) => [...names, name]);
    this.storage.set(DISMISSED_KEY, JSON.stringify(this.dismissed()));
  }

  protected confirmDelete(recurring: Recurring): void {
    this.confirmDialog().open({
      title: 'Excluir recorrente?',
      message: `"${recurring.name}" para de se repetir. Os gastos já lançados continuam.`,
      confirmLabel: 'Excluir',
      runningLabel: 'Excluindo…',
      errorMessage: 'Não foi possível excluir. Tente de novo.',
      run: () => this.api.delete(recurring.id).pipe(tap(() => this.dataChanges.recurringSaved())),
    });
  }
}
