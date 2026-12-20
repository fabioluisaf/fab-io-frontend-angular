import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { EditRequests } from '../../core/edit-requests';
import { DayLabelPipe } from '../../expenses/day-label-pipe';
import { Expense } from '../../expenses/expense';
import { ExpenseCard } from '../../expenses/expense-card/expense-card';
import { expenseConfirmations } from '../../expenses/expense-confirmations';
import { ExpenseListSelection } from '../../expenses/expense-list-selection';
import { PlanEntry } from '../../planning/plan';
import { PendingOccurrenceCard } from '../../recurring/pending-occurrence-card/pending-occurrence-card';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { CalendarTotal } from '../calendar';
import { dayAddition } from '../day-addition';
import { PeriodTotal } from '../period-total/period-total';

@Component({
  selector: 'app-day-expenses',
  imports: [
    ConfirmDialog,
    DayLabelPipe,
    ExpenseCard,
    LucidePlus,
    PendingOccurrenceCard,
    PeriodTotal,
  ],
  templateUrl: './day-expenses.html',
  styleUrl: './day-expenses.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DayExpenses {
  private readonly confirmDialog = viewChild.required(ConfirmDialog);

  private readonly addition = dayAddition();

  protected readonly editRequests = inject(EditRequests);
  protected readonly selection = inject(ExpenseListSelection);
  protected readonly confirm = expenseConfirmations(this.confirmDialog);

  readonly date = input.required<string>();
  readonly total = input.required<CalendarTotal>();
  readonly realized = input.required<readonly Expense[]>();
  readonly planned = input.required<readonly PlanEntry[]>();

  protected readonly addDisabled = this.addition.disabled;
  protected readonly addLabel = computed(() => this.addition.label(this.date()));
  protected readonly dayRealized = computed(() =>
    this.realized().filter(({ date }) => date === this.date()),
  );
  protected readonly dayPlanned = computed(() =>
    this.planned().filter(({ date }) => date === this.date()),
  );

  protected add(): void {
    this.addition.add(this.date());
  }
}
