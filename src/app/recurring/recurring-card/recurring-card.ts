import { CurrencyPipe, DatePipe, NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideTrendingUp, LucideZap } from '@lucide/angular';
import { Observable } from 'rxjs';
import { DataChanges } from '../../core/data-changes';
import { Expense } from '../../expenses/expense';
import { PAYMENT_TYPE_LABELS, paymentColorOf } from '../../payment-methods/payment-type';
import { ActionsMenu } from '../../shared/actions-menu/actions-menu';
import { ExpenseLinkPicker } from '../expense-link-picker/expense-link-picker';
import { describeSchedule, Recurring } from '../recurring';
import { RecurringApi } from '../recurring-api';

@Component({
  selector: 'app-recurring-card',
  imports: [
    ActionsMenu,
    CurrencyPipe,
    DatePipe,
    ExpenseLinkPicker,
    LucideTrendingUp,
    LucideZap,
    NgOptimizedImage,
  ],
  templateUrl: './recurring-card.html',
  styleUrls: ['../../expenses/expense-card/card-surface.css', './recurring-card.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'planned' },
})
export class RecurringCard {
  private readonly api = inject(RecurringApi);
  private readonly dataChanges = inject(DataChanges);

  readonly recurring = input.required<Recurring>();
  readonly editRequested = output<void>();
  readonly deleteRequested = output<void>();

  protected readonly schedule = computed(() => describeSchedule(this.recurring()));
  protected readonly paymentLabel = computed(
    () => PAYMENT_TYPE_LABELS[this.recurring().paymentType],
  );
  protected readonly paymentColor = computed(() => paymentColorOf(this.recurring().paymentType));
  private readonly historyOpen = signal(false);
  protected readonly linking = signal(false);
  protected readonly running = signal(false);
  protected readonly failed = signal(false);

  protected readonly history = rxResource({
    params: () =>
      this.historyOpen()
        ? { id: this.recurring().id, version: this.dataChanges.expenses() }
        : undefined,
    stream: ({ params }) => this.api.listResolved(params.id),
  });

  protected toggleHistory(event: Event): void {
    this.historyOpen.set((event.target as HTMLDetailsElement).open);
  }

  protected undoSkip(date: string): void {
    this.run(this.api.undoSkip(this.recurring().id, date));
  }

  protected link({ id, date }: Expense): void {
    if (date) {
      this.run(this.api.link(this.recurring().id, date, id));
    }
  }

  private run(request: Observable<void>): void {
    this.running.set(true);
    this.failed.set(false);
    request.subscribe({
      next: () => {
        this.running.set(false);
        this.linking.set(false);
        this.dataChanges.recurringSaved();
      },
      error: () => {
        this.running.set(false);
        this.failed.set(true);
      },
    });
  }
}
