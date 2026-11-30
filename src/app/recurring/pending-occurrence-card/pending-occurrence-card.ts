import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { Observable } from 'rxjs';
import { DataChanges } from '../../core/data-changes';
import { Expense } from '../../expenses/expense';
import { PAYMENT_TYPE_LABELS } from '../../payment-methods/payment-type';
import { AmountField } from '../../shared/amount-field/amount-field';
import { toCents } from '../../shared/amount-input';
import { DateField } from '../../shared/date-field/date-field';
import { daysBetween, todayIsoDate } from '../../shared/iso-date';
import { ExpenseLinkPicker } from '../expense-link-picker/expense-link-picker';
import { needsAttention, PendingOccurrence } from '../recurring';
import { RecurringApi } from '../recurring-api';

type Mode = 'idle' | 'launch' | 'link';

@Component({
  selector: 'app-pending-occurrence-card',
  imports: [AmountField, CurrencyPipe, DateField, DatePipe, ExpenseLinkPicker],
  templateUrl: './pending-occurrence-card.html',
  styleUrl: './pending-occurrence-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.attention]': 'attention()' },
})
export class PendingOccurrenceCard {
  private readonly api = inject(RecurringApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly today = todayIsoDate();

  readonly occurrence = input.required<PendingOccurrence>();

  protected readonly recurring = computed(() => this.occurrence().recurring);
  protected readonly paymentLabel = computed(
    () =>
      `${this.recurring().institution.name} · ${PAYMENT_TYPE_LABELS[this.recurring().paymentType]}`,
  );
  protected readonly attention = computed(() => needsAttention(this.occurrence(), this.today));
  protected readonly status = computed(() => {
    const { recurring, date } = this.occurrence();
    const late = daysBetween(date, this.today);
    if (late > 0) {
      return late === 1 ? 'Atrasado 1 dia' : `Atrasado ${late} dias`;
    }
    if (recurring.automatic) {
      return 'Será lançado automaticamente';
    }
    return late === 0 ? 'É hoje' : 'Previsto';
  });

  protected readonly mode = signal<Mode>('idle');
  private readonly expectedCents = computed(() => toCents(this.recurring().amount));
  private readonly expectedDate = computed(() => this.occurrence().date);
  protected readonly cents = linkedSignal(() => this.expectedCents());
  protected readonly expenseDate = linkedSignal(() => this.expectedDate());
  protected readonly running = signal(false);
  protected readonly failed = signal(false);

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
