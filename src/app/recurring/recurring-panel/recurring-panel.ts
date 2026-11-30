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
import { LucideChevronDown, LucidePlus, LucideSparkles } from '@lucide/angular';
import { tap } from 'rxjs';
import { BrowserStorage } from '../../core/browser-storage';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { addDays, addMonths, todayIsoDate } from '../../shared/iso-date';
import { lastLoadedValue } from '../../shared/resource-value';
import { PendingOccurrenceCard } from '../pending-occurrence-card/pending-occurrence-card';
import {
  describeFrequency,
  FREQUENCIES,
  FREQUENCY_GROUP_LABELS,
  joinPending,
  needsAttention,
  Recurring,
  RecurringSuggestion,
  yearlyCost,
} from '../recurring';
import { RecurringApi } from '../recurring-api';
import { RecurringCard } from '../recurring-card/recurring-card';
import { RecurringStore } from '../recurring-store';

const DISMISSED_KEY = 'sugestoes-recorrentes-dispensadas';
const YEARS_OF_PENDING = 9;
const UPCOMING_DAYS = 30;

function parseDismissed(text: string | null): string[] {
  try {
    const stored: unknown = JSON.parse(text ?? '[]');
    return Array.isArray(stored) ? stored.filter((name) => typeof name === 'string') : [];
  } catch {
    return [];
  }
}

@Component({
  selector: 'app-recurring-panel',
  imports: [
    ConfirmDialog,
    CurrencyPipe,
    DatePipe,
    LucideChevronDown,
    LucidePlus,
    LucideSparkles,
    PendingOccurrenceCard,
    RecurringCard,
  ],
  templateUrl: './recurring-panel.html',
  styleUrl: './recurring-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecurringPanel {
  private readonly api = inject(RecurringApi);
  private readonly storage = inject(BrowserStorage);
  private readonly dataChanges = inject(DataChanges);
  protected readonly editRequests = inject(EditRequests);
  protected readonly store = inject(RecurringStore);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly today = todayIsoDate();

  protected readonly describeFrequency = describeFrequency;
  protected readonly yearly = computed(() => yearlyCost(this.store.recurring()));
  protected readonly groups = computed(() =>
    FREQUENCIES.map((frequency) => ({
      frequency,
      label: FREQUENCY_GROUP_LABELS[frequency],
      items: this.store.recurring().filter((item) => item.frequency === frequency),
    })).filter(({ items }) => items.length > 0),
  );

  private readonly versions = computed(() => ({
    recurring: this.dataChanges.recurring(),
    expenses: this.dataChanges.expenses(),
  }));
  private readonly pendingDates = rxResource({
    params: () => this.versions(),
    stream: () =>
      this.api.listPending(
        `${addMonths(this.today.slice(0, 7), -12 * YEARS_OF_PENDING)}-01`,
        addDays(this.today, UPCOMING_DAYS),
      ),
  });
  private readonly shownPending = lastLoadedValue(this.pendingDates);
  private readonly occurrences = computed(() =>
    joinPending(this.store.recurring(), this.shownPending() ?? []),
  );
  protected readonly pending = computed(() =>
    this.occurrences().filter((occurrence) => needsAttention(occurrence, this.today)),
  );
  protected readonly upcoming = computed(() =>
    this.occurrences().filter((occurrence) => !needsAttention(occurrence, this.today)),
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
