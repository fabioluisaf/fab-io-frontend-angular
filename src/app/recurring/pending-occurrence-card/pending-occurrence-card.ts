import { formatDate } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  input,
  linkedSignal,
  LOCALE_ID,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Observable, tap } from 'rxjs';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import {
  EntryCard,
  categoryTag,
  EntryTag,
  paymentTag,
  RECURRING_TAG,
} from '../../expenses/entry-card/entry-card';
import { Expense } from '../../expenses/expense';
import {
  ActionId,
  EDIT_ACTION,
  ItemAction,
  LINK_ACTION,
  SKIP_ACTION,
  StartActions,
} from '../../shared/actions-menu/item-action';
import { AmountField } from '../../shared/amount-field/amount-field';
import { toCents } from '../../shared/amount-input';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { DateField } from '../../shared/date-field/date-field';
import { parseIsoDate, todayIsoDate } from '../../shared/iso-date';
import { lateLabel, TODAY_LABEL } from '../../shared/late-label';
import { ExpenseLinkPicker } from '../expense-link-picker/expense-link-picker';
import { needsAttention, PendingOccurrence } from '../recurring';
import { RecurringApi } from '../recurring-api';

type Mode = 'idle' | 'launch' | 'link';

@Component({
  selector: 'app-pending-occurrence-card',
  imports: [AmountField, ConfirmDialog, DateField, EntryCard, ExpenseLinkPicker],
  templateUrl: './pending-occurrence-card.html',
  styleUrl: './pending-occurrence-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.attention]': 'attention()' },
})
export class PendingOccurrenceCard {
  private readonly api = inject(RecurringApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly injector = inject(Injector);
  private readonly locale = inject(LOCALE_ID);
  private readonly confirmDialog = viewChild(ConfirmDialog);
  private readonly editRequests = inject(EditRequests);
  private readonly today = todayIsoDate();

  readonly occurrence = input.required<PendingOccurrence>();
  readonly showDate = input(false, { transform: booleanAttribute });
  readonly dashed = input(false, { transform: booleanAttribute });
  readonly arrow = input(false, { transform: booleanAttribute });
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly selected = input(false);
  readonly selectedChange = output<boolean>();

  protected readonly recurring = computed(() => this.occurrence().recurring);
  protected readonly launchAction = computed<ItemAction>(() =>
    this.recurring().estimated
      ? { id: 'realize', label: 'Confirmar valor', shortLabel: 'Confirmar' }
      : { id: 'realize', label: 'Lançar' },
  );
  protected readonly startActions = computed<StartActions>(() => [
    this.launchAction(),
    LINK_ACTION,
    EDIT_ACTION,
  ]);
  protected readonly endAction = SKIP_ACTION;
  protected readonly attention = computed(() => needsAttention(this.occurrence(), this.today));
  private readonly status = computed(
    () => lateLabel(this.occurrence().date, this.today) ?? (this.attention() ? TODAY_LABEL : null),
  );
  private readonly dateLabel = computed(() =>
    formatDate(parseIsoDate(this.occurrence().date), 'dd/MM/yyyy', this.locale),
  );
  protected readonly tags = computed<EntryTag[]>(() => {
    const recurring = this.recurring();
    const status = this.status();
    return [
      ...(status ? [{ label: status, warning: true }] : []),
      ...(this.showDate() ? [{ label: this.dateLabel() }] : []),
      categoryTag(recurring.category),
      paymentTag(recurring),
      RECURRING_TAG,
    ];
  });

  protected readonly mode = signal<Mode>('idle');
  private readonly expectedCents = computed(() => toCents(this.recurring().amount));
  private readonly expectedDate = computed(() => this.occurrence().date);
  protected readonly cents = linkedSignal(() => this.expectedCents());
  protected readonly expenseDate = linkedSignal(() => this.expectedDate());
  protected readonly running = signal(false);
  protected readonly failed = signal(false);
  protected readonly skipRequested = signal(false);

  protected request(action: ActionId): void {
    switch (action) {
      case 'realize':
        return this.mode.set('launch');
      case 'link':
        return this.mode.set('link');
      case 'edit':
        return this.editRequests.editRecurring(this.recurring());
      case 'skip':
        return this.confirmSkip();
    }
  }

  protected launch(): void {
    const { recurring, date } = this.occurrence();
    this.run(this.api.launch(recurring.id, date, this.cents() / 100, this.expenseDate()));
  }

  protected confirmSkip(): void {
    const { recurring, date } = this.occurrence();
    const message = `"${recurring.name}" de ${this.dateLabel()} não será lançado. Para desfazer, abra o histórico dele em Recorrentes.`;
    this.skipRequested.set(true);
    afterNextRender(
      () =>
        this.confirmDialog()?.open({
          title: 'Pular esta data?',
          message,
          confirmLabel: 'Pular',
          runningLabel: 'Pulando…',
          errorMessage: 'Não foi possível pular. Tente de novo.',
          run: () =>
            this.api.skip(recurring.id, date).pipe(tap(() => this.dataChanges.recurringSaved())),
        }),
      { injector: this.injector },
    );
  }

  protected link(expense: Expense): void {
    const { recurring, date } = this.occurrence();
    this.run(this.api.link(recurring.id, date, expense.id));
  }

  private run(request: Observable<void>): void {
    this.running.set(true);
    this.failed.set(false);
    request.subscribe({
      next: () => {
        this.running.set(false);
        this.mode.set('idle');
        this.dataChanges.recurringSaved();
      },
      error: () => {
        this.running.set(false);
        this.failed.set(true);
      },
    });
  }
}
