import { CurrencyPipe, formatDate } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  output,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideCircle, LucideCircleCheck, LucideCircleDot } from '@lucide/angular';
import {
  categoryTag,
  EntryCard,
  EntryTag,
  paymentTag,
  RECURRING_TAG,
} from '../entry-card/entry-card';
import { Expense } from '../expense';
import { ExpensesApi } from '../expenses-api';
import {
  ActionId,
  COPY_ACTION,
  DELETE_ACTION,
  EDIT_ACTION,
  ItemAction,
  REALIZE_ACTION,
  SELECT_ACTION,
  StartActions,
} from '../../shared/actions-menu/item-action';
import { todayIsoDate } from '../../shared/iso-date';
import { lateLabel, TODAY_LABEL } from '../../shared/late-label';
import { valueOr } from '../../shared/resource-value';
import { uniqueId } from '../../shared/unique-id';

type InstallmentStatus = 'paid' | 'current' | 'future';

const STATUS_LABELS: Readonly<Record<InstallmentStatus, string>> = {
  paid: 'Paga',
  current: 'Fatura atual',
  future: 'Futura',
};

function statusOf(paid: boolean, current: boolean): InstallmentStatus {
  if (paid) {
    return 'paid';
  }
  return current ? 'current' : 'future';
}

@Component({
  selector: 'app-expense-card',
  imports: [CurrencyPipe, EntryCard, LucideCircle, LucideCircleCheck, LucideCircleDot],
  templateUrl: './expense-card.html',
  styleUrl: './expense-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpenseCard {
  private readonly api = inject(ExpensesApi);
  private readonly locale = inject(LOCALE_ID);

  readonly expense = input.required<Expense>();
  readonly invoiceView = input(false, { transform: booleanAttribute });
  readonly showPayment = input(false, { transform: booleanAttribute });
  readonly dashedWhenPlanned = input(false, { transform: booleanAttribute });
  readonly markRecurring = input(false, { transform: booleanAttribute });
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly selected = input(false);
  readonly selectedChange = output<boolean>();
  readonly offerSelection = input(false, { transform: booleanAttribute });
  readonly selectRequested = output<void>();
  readonly editRequested = output<void>();
  readonly copyRequested = output<void>();
  readonly realizeRequested = output<void>();
  readonly deleteRequested = output<void>();

  protected readonly detailsId = uniqueId('gasto-detalhes');
  protected readonly expanded = signal(false);
  protected readonly endAction = DELETE_ACTION;
  protected readonly startActions = computed<StartActions>(() => [
    EDIT_ACTION,
    COPY_ACTION,
    ...(this.expense().realized ? [] : [REALIZE_ACTION]),
  ]);
  protected readonly menuExtras = computed<readonly ItemAction[]>(() =>
    this.offerSelection() && !this.selectable() ? [SELECT_ACTION] : [],
  );
  private readonly today = todayIsoDate();

  protected readonly late = computed(() => {
    const { date, realized } = this.expense();
    if (!date || realized) {
      return null;
    }
    return lateLabel(date, this.today) ?? (date === this.today ? TODAY_LABEL : null);
  });
  protected readonly recurring = computed(() => this.markRecurring() && this.expense().recurring);
  protected readonly tags = computed<EntryTag[]>(() => {
    const expense = this.expense();
    const late = this.late();
    return [
      ...(late ? [{ label: late, warning: true }] : []),
      categoryTag(expense.category),
      ...(!this.invoiceView() || this.showPayment() ? [paymentTag(expense)] : []),
      ...(this.recurring() ? [RECURRING_TAG] : []),
    ];
  });
  protected readonly nameSuffix = computed(() => {
    const { installment } = this.expense();
    return this.invoiceView() && installment ? `${installment.number}/${installment.count}` : null;
  });
  protected readonly amountSuffix = computed(() => {
    const { installment } = this.expense();
    return !this.invoiceView() && installment ? `em ${installment.count}x` : null;
  });
  protected readonly amount = computed(() => {
    const { amount, installment } = this.expense();
    return this.invoiceView() ? amount : (installment?.purchaseAmount ?? amount);
  });
  private readonly installmentsRequested = linkedSignal<boolean, boolean>({
    source: () => this.expanded(),
    computation: (expanded, previous) => expanded || (previous?.value ?? false),
  });

  private readonly installmentParts = rxResource({
    params: () =>
      this.installmentsRequested() ? this.expense().installment?.purchaseId : undefined,
    stream: ({ params }) => this.api.listInstallments(params),
  });

  protected readonly installmentsLoading = this.installmentParts.isLoading;
  protected readonly installmentsFailed = computed(() => !!this.installmentParts.error());
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly installments = computed(() => {
    const parts = valueOr(this.installmentParts, []);
    const isPaid = (dueDate: string | null) => !!dueDate && dueDate <= this.today;
    const current = parts.find((part) => !isPaid(part.invoiceDueDate));
    return parts.map((part) => ({
      ...part,
      status: statusOf(isPaid(part.invoiceDueDate), part === current),
      invoiceLabel: part.invoiceDueDate
        ? formatDate(`${part.invoiceDueDate}T00:00`, 'MMM y', this.locale).replaceAll('.', '')
        : 'Sem fatura',
    }));
  });

  protected request(action: ActionId): void {
    switch (action) {
      case 'edit':
        return this.editRequested.emit();
      case 'copy':
        return this.copyRequested.emit();
      case 'select':
        return this.selectRequested.emit();
      case 'realize':
        return this.realizeRequested.emit();
      case 'delete':
        return this.deleteRequested.emit();
    }
  }
}
