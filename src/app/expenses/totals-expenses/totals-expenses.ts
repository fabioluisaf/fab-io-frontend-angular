import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import { AutoHideScrollbar } from '../../shared/auto-hide-scrollbar';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { DateRange, monthDates } from '../../shared/date-range';
import { onChange } from '../../shared/on-change';
import { valueOr } from '../../shared/resource-value';
import { DayLabelPipe } from '../day-label-pipe';
import { Expense, ExpenseFilter } from '../expense';
import { ExpenseCard } from '../expense-card/expense-card';
import { ExpenseNameSearch } from '../expense-name-search/expense-name-search';
import { expenseConfirmations } from '../expense-confirmations';
import { ExpenseListSelection } from '../expense-list-selection';
import { ExpensesApi } from '../expenses-api';
import { groupByDay } from '../group-by-day';
import { PeriodFilter } from '../period-filter/period-filter';

interface MonthExpenses {
  realized: Expense[];
  planned: Expense[];
}

@Component({
  selector: 'app-totals-expenses',
  imports: [
    AutoHideScrollbar,
    ConfirmDialog,
    DayLabelPipe,
    ExpenseCard,
    ExpenseNameSearch,
    PeriodFilter,
  ],
  templateUrl: './totals-expenses.html',
  styleUrl: './totals-expenses.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TotalsExpenses {
  private readonly api = inject(ExpensesApi);
  private readonly dataVersion = inject(DataChanges).expenses;
  private readonly confirmDialog = viewChild.required(ConfirmDialog);

  protected readonly editRequests = inject(EditRequests);
  protected readonly selection = inject(ExpenseListSelection);
  protected readonly confirm = expenseConfirmations(this.confirmDialog);

  readonly month = input.required<string>();
  readonly filters = input.required<readonly ExpenseFilter[]>();
  readonly customRange = model<DateRange | null>(null);

  private readonly resource = rxResource({
    params: () => ({
      range: this.customRange() ?? monthDates(this.month()),
      filters: this.filters(),
      version: this.dataVersion(),
    }),
    stream: ({ params }) => this.api.listRange(params.range, params.filters),
  });

  protected readonly loading = this.resource.isLoading;
  protected readonly failed = computed(() => this.resource.status() === 'error');
  protected readonly expenses = linkedSignal<MonthExpenses | undefined, MonthExpenses | undefined>({
    source: () => valueOr(this.resource, undefined),
    computation: (value, previous) => value ?? previous?.value,
  });
  protected readonly days = computed(() => groupByDay(this.expenses()?.realized ?? []));
  private readonly narrowed = computed(
    () => this.filters().length > 0 || this.customRange() !== null,
  );
  protected readonly title = computed(() =>
    this.narrowed() ? 'Gastos filtrados' : 'Gastos do mês',
  );
  protected readonly emptyMessage = computed(() =>
    this.narrowed() ? 'Nenhum gasto encontrado.' : 'Nenhum gasto neste mês.',
  );
  protected readonly countLabel = computed(() => {
    const expenses = this.expenses();
    if (!expenses) {
      return '';
    }
    const count = expenses.realized.length + expenses.planned.length;
    return `${count} ${count === 1 ? 'gasto' : 'gastos'}`;
  });

  constructor() {
    onChange(this.expenses, (expenses) =>
      this.selection.retain(
        new Set([...(expenses?.realized ?? []), ...(expenses?.planned ?? [])].map(({ id }) => id)),
      ),
    );
  }

  protected toggle(expense: Expense): void {
    this.selection.toggle(expense, expense.amount);
  }

  protected select(expense: Expense, selected: boolean): void {
    this.selection.set(expense, selected, expense.amount);
  }

  protected reload(): void {
    this.resource.reload();
  }
}
