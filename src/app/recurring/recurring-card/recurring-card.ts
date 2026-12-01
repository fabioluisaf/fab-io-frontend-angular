import { CurrencyPipe, DatePipe } from '@angular/common';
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
import { LucideTrendingUp } from '@lucide/angular';
import { Observable } from 'rxjs';
import { DataChanges } from '../../core/data-changes';
import {
  AUTOMATIC_TAG,
  EntryCard,
  EntryTag,
  paymentTag,
} from '../../expenses/entry-card/entry-card';
import { Expense } from '../../expenses/expense';
import {
  ActionId,
  COPY_ACTION,
  DELETE_ACTION,
  EDIT_ACTION,
  StartActions,
} from '../../shared/actions-menu/item-action';
import { ExpenseLinkPicker } from '../expense-link-picker/expense-link-picker';
import { describeSchedule, Recurring } from '../recurring';
import { RecurringApi } from '../recurring-api';

@Component({
  selector: 'app-recurring-card',
  imports: [CurrencyPipe, DatePipe, EntryCard, ExpenseLinkPicker, LucideTrendingUp],
  templateUrl: './recurring-card.html',
  styleUrl: './recurring-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecurringCard {
  private readonly api = inject(RecurringApi);
  private readonly dataChanges = inject(DataChanges);

  readonly recurring = input.required<Recurring>();
  readonly editRequested = output<void>();
  readonly copyRequested = output<void>();
  readonly deleteRequested = output<void>();

  protected readonly startActions: StartActions = [EDIT_ACTION, COPY_ACTION];
  protected readonly endAction = DELETE_ACTION;
  protected readonly tags = computed<EntryTag[]>(() => {
    const recurring = this.recurring();
    return [
      { label: describeSchedule(recurring) },
      { label: recurring.category },
      paymentTag(recurring),
      ...(recurring.automatic ? [AUTOMATIC_TAG] : []),
    ];
  });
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

  protected request(action: ActionId): void {
    switch (action) {
      case 'edit':
        return this.editRequested.emit();
      case 'copy':
        return this.copyRequested.emit();
      case 'delete':
        return this.deleteRequested.emit();
    }
  }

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
