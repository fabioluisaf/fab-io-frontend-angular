import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { AccountService } from '../../core/account';
import { Connectivity } from '../../core/connectivity';
import { CurrentDay } from '../../core/current-day';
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
  private readonly today = inject(CurrentDay).date;
  private readonly accounts = inject(AccountService);
  private readonly connection = inject(Connectivity).expenses;
  private readonly confirmDialog = viewChild.required(ConfirmDialog);

  protected readonly editRequests = inject(EditRequests);
  protected readonly selection = inject(ExpenseListSelection);
  protected readonly confirm = expenseConfirmations(this.confirmDialog);

  readonly date = input.required<string>();
  readonly total = input.required<CalendarTotal>();
  readonly realized = input.required<readonly Expense[]>();
  readonly planned = input.required<readonly PlanEntry[]>();

  private readonly future = computed(() => this.date() > this.today());
  protected readonly addDisabled = computed(
    () => !this.accounts.canEdit() || this.connection.offline(),
  );
  protected readonly addLabel = computed(() => (this.future() ? 'Planejar gasto' : 'Novo gasto'));
  protected readonly dayRealized = computed(() =>
    this.realized().filter(({ date }) => date === this.date()),
  );
  protected readonly dayPlanned = computed(() =>
    this.planned().filter(({ date }) => date === this.date()),
  );

  protected add(): void {
    if (this.future()) {
      this.editRequests.newRecurring(null, this.date());
    } else {
      this.editRequests.newExpense(this.date());
    }
  }
}
