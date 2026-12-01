import { CurrencyPipe, DatePipe, NgOptimizedImage } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { LucideCircleCheck, LucidePencil, LucideRepeat, LucideZap } from '@lucide/angular';
import { Observable } from 'rxjs';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import { Expense } from '../../expenses/expense';
import { PAYMENT_TYPE_LABELS, paymentColorOf } from '../../payment-methods/payment-type';
import { ActionsMenu } from '../../shared/actions-menu/actions-menu';
import { AmountField } from '../../shared/amount-field/amount-field';
import { toCents } from '../../shared/amount-input';
import { DateField } from '../../shared/date-field/date-field';
import { checkedValue } from '../../shared/input-value';
import { daysBetween, todayIsoDate } from '../../shared/iso-date';
import { SwipeAction, SwipeActions } from '../../shared/swipe-actions/swipe-actions';
import { ExpenseLinkPicker } from '../expense-link-picker/expense-link-picker';
import { needsAttention, PendingOccurrence } from '../recurring';
import { RecurringApi } from '../recurring-api';

type Mode = 'idle' | 'launch' | 'link';

@Component({
  selector: 'app-pending-occurrence-card',
  imports: [
    ActionsMenu,
    AmountField,
    CurrencyPipe,
    DateField,
    DatePipe,
    ExpenseLinkPicker,
    LucideCircleCheck,
    LucidePencil,
    LucideRepeat,
    LucideZap,
    NgOptimizedImage,
    SwipeAction,
    SwipeActions,
  ],
  templateUrl: './pending-occurrence-card.html',
  styleUrls: ['../../expenses/expense-card/card-surface.css', './pending-occurrence-card.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'planned',
    '[class.attention]': 'attention()',
    '[class.selectable]': 'selectable()',
    '[class.selected]': 'selectable() && selected()',
  },
})
export class PendingOccurrenceCard {
  private readonly api = inject(RecurringApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly editRequests = inject(EditRequests);
  private readonly today = todayIsoDate();

  readonly occurrence = input.required<PendingOccurrence>();
  readonly showDate = input(false, { transform: booleanAttribute });
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly selected = input(false);
  readonly selectedChange = output<boolean>();

  protected readonly checkedValue = checkedValue;

  protected readonly recurring = computed(() => this.occurrence().recurring);
  protected readonly paymentLabel = computed(
    () => PAYMENT_TYPE_LABELS[this.recurring().paymentType],
  );
  protected readonly paymentColor = computed(() => paymentColorOf(this.recurring().paymentType));
  protected readonly launchLabel = computed(() =>
    this.recurring().estimated ? 'Confirmar valor' : 'Lançar',
  );
  protected readonly attention = computed(() => needsAttention(this.occurrence(), this.today));
  protected readonly status = computed(() => {
    const late = daysBetween(this.occurrence().date, this.today);
    if (late > 0) {
      return late === 1 ? 'Atrasado 1 dia' : `Atrasado ${late} dias`;
    }
    return this.attention() ? 'É hoje' : null;
  });

  protected readonly mode = signal<Mode>('idle');
  private readonly expectedCents = computed(() => toCents(this.recurring().amount));
  private readonly expectedDate = computed(() => this.occurrence().date);
  protected readonly cents = linkedSignal(() => this.expectedCents());
  protected readonly expenseDate = linkedSignal(() => this.expectedDate());
  protected readonly running = signal(false);
  protected readonly failed = signal(false);

  protected edit(): void {
    this.editRequests.editRecurring(this.recurring());
  }

  protected launch(): void {
    const { recurring, date } = this.occurrence();
    this.run(this.api.launch(recurring.id, date, this.cents() / 100, this.expenseDate()));
  }

  protected skip(): void {
    const { recurring, date } = this.occurrence();
    this.run(this.api.skip(recurring.id, date));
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
