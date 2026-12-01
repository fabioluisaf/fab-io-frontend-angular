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
import { Expense } from '../../expenses/expense';
import { ExpenseCard } from '../../expenses/expense-card/expense-card';
import { expenseConfirmations } from '../../expenses/expense-confirmations';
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
import { withMember } from '../../shared/with-member';
import { planEntries, planGroups, totalUntil } from '../plan';
import { PlannedList } from '../planned-list/planned-list';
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
    ExpenseCard,
    LucideCalendarDays,
    LucideChevronDown,
    LucideLayers,
    LucidePlus,
    LucideSparkles,
    PendingOccurrenceCard,
    PlannedList,
    RecurringCard,
    SegmentedSelector,
  ],
  templateUrl: './planned-panel.html',
  styleUrl: './planned-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannedPanel {
  private readonly api = inject(RecurringApi);
  private readonly locale = inject(LOCALE_ID);
  private readonly storage = inject(BrowserStorage);
  private readonly dataChanges = inject(DataChanges);
  protected readonly editRequests = inject(EditRequests);
  protected readonly recurringStore = inject(RecurringStore);
  protected readonly plannedStore = inject(PlannedStore);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  protected readonly confirmations = expenseConfirmations(this.confirmDialog);
  private readonly today = todayIsoDate();

  protected readonly describeFrequency = describeFrequency;
  protected readonly views: SelectorOption<PlannedView>[] = [
    { value: 'date', label: 'Por data' },
    { value: 'group', label: 'Por grupo' },
  ];
  protected readonly view = signal<PlannedView>(
    this.storage.get(VIEW_KEY) === 'group' ? 'group' : 'date',
  );
  protected readonly openSections = signal<ReadonlySet<string>>(new Set());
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
  protected readonly pendingTotal = computed(() =>
    this.pending().reduce((sum, { recurring }) => sum + recurring.amount, 0),
  );
  protected readonly pendingEstimated = computed(() =>
    this.pending().some(({ recurring }) => recurring.estimated),
  );
  protected readonly entries = computed(() =>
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
    this.openSections.set(new Set());
    this.storage.set(VIEW_KEY, view);
  }

  protected onToggle(id: string, event: Event): void {
    const { open } = event.target as HTMLDetailsElement;
    this.openSections.update((current) => withMember(current, id, open));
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
