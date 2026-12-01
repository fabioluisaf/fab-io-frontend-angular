import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  LucideCalendar1,
  LucideCalendarDays,
  LucideChevronDown,
  LucidePlus,
  LucideRepeat,
  LucideSparkles,
} from '@lucide/angular';
import { tap } from 'rxjs';
import { BrowserStorage } from '../../core/browser-storage';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import { expenseConfirmations } from '../../expenses/expense-confirmations';
import { PendingOccurrenceCard } from '../../recurring/pending-occurrence-card/pending-occurrence-card';
import {
  describeFrequency,
  isFinished,
  joinPending,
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
import { firstPendingDate, PlanningAttention } from '../planning-attention';
import { PlannedList } from '../planned-list/planned-list';
import { PlannedStore } from '../planned-store';

const DISMISSED_KEY = 'sugestoes-recorrentes-dispensadas';
const MONTHS_AHEAD = 12;
const UPCOMING_DAYS = 30;
const VIEW_KEY = 'visao-dos-planejados';

type PlannedView = 'date' | 'recurring' | 'once';
type RecurringStatus = 'active' | 'finished';

const PREVIOUS_GROUP_VIEW = 'group';

function parseView(text: string | null): PlannedView {
  if (text === 'recurring' || text === PREVIOUS_GROUP_VIEW) {
    return 'recurring';
  }
  return text === 'once' ? 'once' : 'date';
}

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
    LucideCalendar1,
    LucideCalendarDays,
    LucideChevronDown,
    LucidePlus,
    LucideRepeat,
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
  private readonly storage = inject(BrowserStorage);
  private readonly dataChanges = inject(DataChanges);
  protected readonly editRequests = inject(EditRequests);
  private readonly attention = inject(PlanningAttention);
  protected readonly recurringStore = inject(RecurringStore);
  protected readonly plannedStore = inject(PlannedStore);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  protected readonly confirmations = expenseConfirmations(this.confirmDialog);
  private readonly today = todayIsoDate();

  protected readonly describeFrequency = describeFrequency;
  protected readonly views = computed<SelectorOption<PlannedView>[]>(() => [
    { value: 'date', label: 'Por data', count: this.attention.total() },
    { value: 'recurring', label: 'Recorrentes', count: this.attention.recurringCount() },
    { value: 'once', label: 'Uma vez', count: this.attention.onceCount() },
  ]);
  protected readonly view = signal<PlannedView>(parseView(this.storage.get(VIEW_KEY)));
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
        firstPendingDate(this.today),
        lastDayOfMonth(addMonths(this.today.slice(0, 7), MONTHS_AHEAD - 1)),
      ),
  });
  private readonly shownPending = lastLoadedValue(this.pendingDates);
  private readonly occurrences = computed(() =>
    joinPending(this.recurringStore.recurring(), this.shownPending() ?? []),
  );
  protected readonly pending = this.attention.occurrences;
  protected readonly pendingTotal = computed(() =>
    this.pending().reduce((sum, { recurring }) => sum + recurring.amount, 0),
  );
  protected readonly pendingEstimated = computed(() =>
    this.pending().some(({ recurring }) => recurring.estimated),
  );
  protected readonly entries = computed(() =>
    planEntries(this.plannedStore.expenses(), this.occurrences()),
  );
  protected readonly onceEntries = computed(() =>
    this.entries().filter(({ kind }) => kind === 'expense'),
  );
  protected readonly shownEntries = computed(() =>
    this.view() === 'once' ? this.onceEntries() : this.entries(),
  );
  protected readonly upcomingTotal = computed(() =>
    totalUntil(this.entries(), addDays(this.today, UPCOMING_DAYS)),
  );
  protected readonly upcomingEstimated = computed(() =>
    this.entries().some(
      ({ estimated, reference }) => estimated && reference <= addDays(this.today, UPCOMING_DAYS),
    ),
  );
  private readonly recurringByStatus = computed<Record<RecurringStatus, Recurring[]>>(() => {
    const recurring = this.recurringStore.recurring();
    return {
      active: recurring.filter((item) => !isFinished(item)),
      finished: recurring.filter(isFinished),
    };
  });
  protected readonly selectedStatuses = signal<ReadonlySet<RecurringStatus>>(new Set(['active']));
  protected readonly statusOptions = computed(() => [
    {
      value: 'active' as const,
      label: 'Ativos',
      count: this.recurringByStatus().active.length,
    },
    {
      value: 'finished' as const,
      label: 'Finalizados',
      count: this.recurringByStatus().finished.length,
    },
  ]);
  protected readonly hasRecurring = computed(() => this.recurringStore.recurring().length > 0);
  protected readonly emptyRecurringMessage = computed(() => {
    if (!this.hasRecurring()) {
      return 'Nenhum recorrente cadastrado.';
    }
    return this.selectedStatuses().has('active')
      ? 'Nenhum recorrente ativo.'
      : 'Nenhum recorrente finalizado.';
  });
  private readonly filteredRecurring = computed(() =>
    this.recurringStore
      .recurring()
      .filter((item) => this.selectedStatuses().has(isFinished(item) ? 'finished' : 'active')),
  );
  protected readonly groups = computed(() =>
    planGroups(this.filteredRecurring()).map((group) => ({
      ...group,
      id: `grupo-${group.name ?? ''}`,
      title: group.name ?? 'Sem grupo',
    })),
  );
  protected readonly loaded = computed(
    () => this.recurringStore.loaded() && this.plannedStore.loaded(),
  );
  protected readonly failed = computed(
    () =>
      this.recurringStore.failed() ||
      this.plannedStore.failed() ||
      this.attention.failed() ||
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

  protected toggleStatus(status: RecurringStatus): void {
    this.selectedStatuses.update((current) => {
      const next = withMember(current, status, !current.has(status));
      return next.size > 0 ? next : current;
    });
  }

  protected onToggle(id: string, event: Event): void {
    const { open } = event.target as HTMLDetailsElement;
    this.openSections.update((current) => withMember(current, id, open));
  }

  protected reload(): void {
    this.recurringStore.reload();
    this.plannedStore.reload();
    this.attention.reload();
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
