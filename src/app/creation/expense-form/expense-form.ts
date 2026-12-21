import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideCheck, LucideClock } from '@lucide/angular';
import { CategoryField } from '../../expenses/category-field/category-field';
import { Expense, NewExpense } from '../../expenses/expense';
import { ExpensesApi } from '../../expenses/expenses-api';
import { installmentPlan } from '../../expenses/installments-field/installment-plan';
import { InstallmentCount } from '../../expenses/installments-field/installment-count';
import { InstallmentsField } from '../../expenses/installments-field/installments-field';
import { InvoiceMonthField } from '../../expenses/invoice-month-field/invoice-month-field';
import { isCreditCard, mostUsedFirst, PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodPicker } from '../../payment-methods/payment-method-picker/payment-method-picker';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { AmountField } from '../../shared/amount-field/amount-field';
import { DateField } from '../../shared/date-field/date-field';
import { DateRow } from '../../shared/date-field/date-row';
import { SwitchField } from '../../shared/switch-field/switch-field';
import { valueOr } from '../../shared/resource-value';
import { uniqueId } from '../../shared/unique-id';
import { textValue } from '../../shared/input-value';
import { toCents } from '../../shared/amount-input';
import { todayIsoDate } from '../../shared/iso-date';
import { formSubmission, hasErrors, MAX_TEXT_LENGTH } from '../../shared/form-submission';

type Field = 'amount' | 'name' | 'method' | 'date' | 'category';

@Component({
  selector: 'app-expense-form',
  imports: [
    AmountField,
    CategoryField,
    CurrencyPipe,
    DateField,
    DateRow,
    InstallmentCount,
    InstallmentsField,
    InvoiceMonthField,
    LucideCheck,
    LucideClock,
    PaymentMethodPicker,
    SwitchField,
  ],
  templateUrl: './expense-form.html',
  styleUrl: './expense-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpenseForm {
  protected readonly textValue = textValue;
  private readonly expensesApi = inject(ExpensesApi);
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);

  readonly expense = input<Expense | null>(null);
  readonly copyOf = input<Expense | null>(null);
  readonly initialDate = input<string | null>(null);
  readonly saved = output<void>();
  readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  protected readonly id = uniqueId('gasto');

  private readonly methods = rxResource({ stream: () => this.paymentMethodsApi.list() });
  private readonly original = rxResource({
    params: () => this.expense() ?? this.copyOf() ?? undefined,
    stream: ({ params }) => this.expensesApi.loadForEdit(params),
  });

  protected readonly editing = computed(() => this.expense() !== null);
  protected readonly copying = computed(() => !this.editing() && this.copyOf() !== null);
  protected readonly editingPurchase = computed(() => !!this.expense()?.installment);
  protected readonly loading = computed(
    () => (this.editing() || this.copying()) && !this.original.hasValue(),
  );
  protected readonly loadFailed = computed(() => this.original.status() === 'error');

  protected readonly amountCents = signal(0);
  protected readonly name = signal('');
  protected readonly realized = signal(true);
  protected readonly date = linkedSignal(() => this.initialDate() ?? todayIsoDate());
  protected readonly invoiceMonth = signal('');
  protected readonly plannedMonth = signal('');
  protected readonly category = signal('');
  protected readonly description = signal('');
  private readonly group = signal<string | null>(null);
  protected readonly submission = formSubmission();

  readonly formId = `${this.id}-form`;
  readonly ready = computed(() => !this.loading() && !this.loadFailed());
  readonly saving = this.submission.saving;

  protected readonly methodsByUsage = computed(() => mostUsedFirst(valueOr(this.methods, [])));
  protected readonly methodsFailed = computed(() => this.methods.status() === 'error');
  protected readonly methodId = linkedSignal<
    { methods: PaymentMethod[]; preferred: string | null },
    string | null
  >({
    source: () => ({
      methods: this.methodsByUsage(),
      preferred: valueOr(this.original, null)?.paymentMethodId ?? null,
    }),
    computation: ({ methods, preferred }, previous) => {
      const available = (id: string | null | undefined) =>
        id ? methods.some((method) => method.id === id) : false;
      if (preferred && previous?.source.preferred !== preferred && available(preferred)) {
        return preferred;
      }
      if (available(previous?.value)) {
        return previous!.value;
      }
      return available(preferred) ? preferred : (methods[0]?.id ?? null);
    },
  });
  protected readonly selectedMethod = computed(
    () => this.methodsByUsage().find(({ id }) => id === this.methodId()) ?? null,
  );
  protected readonly isCredit = computed(() => this.selectedMethod()?.paymentType === 'CREDITO');
  protected readonly installmentsAvailable = computed(() =>
    this.editing() ? this.editingPurchase() : this.isCredit(),
  );
  protected readonly plan = installmentPlan(this.amountCents, this.installmentsAvailable);
  protected readonly visibleMethods = computed(() =>
    this.editingPurchase() || this.plan.count() > 1
      ? this.methodsByUsage().filter(isCreditCard)
      : this.methodsByUsage(),
  );
  protected readonly dateOptional = computed(() => !this.realized() && this.plan.count() === 1);
  protected readonly choosesMonth = computed(() => this.dateOptional() && !this.isCredit());

  protected readonly errors = computed<Record<Field, string | null>>(() => {
    const name = this.name().trim();
    const category = this.category().trim();
    return {
      amount: this.amountCents() === 0 ? 'Informe o valor.' : null,
      name: name ? null : 'Informe o nome do gasto.',
      method: this.methodId() ? null : 'Escolha o método de pagamento.',
      date: this.dateError(),
      category: category ? null : 'Informe a categoria.',
    };
  });

  protected readonly maxTextLength = MAX_TEXT_LENGTH;

  constructor() {
    effect(() => {
      if (this.original.hasValue()) {
        const draft = this.original.value();
        untracked(() => this.apply(draft));
      }
    });
  }

  private dateError(): string | null {
    if (this.date()) {
      return null;
    }
    if (!this.dateOptional()) {
      return 'Informe a data.';
    }
    if (this.isCredit()) {
      return this.invoiceMonth() ? null : 'Escolha data ou fatura.';
    }
    return this.plannedMonth() ? null : 'Escolha data ou mês.';
  }

  protected errorFor(field: Field): string | null {
    return this.submission.submitted() ? this.errors()[field] : null;
  }

  protected save(event: Event): void {
    this.submission.start(event);
    const method = this.methodId();
    if (hasErrors(this.errors()) || !method) {
      this.submission.focusFirstError();
      return;
    }
    const description = this.description().trim();
    const editing = this.expense();
    const changes: NewExpense = {
      name: this.name().trim(),
      amount: this.amountCents() / 100,
      category: this.category().trim(),
      paymentMethodId: method,
      date: this.date() || null,
      description: description || null,
      realized: this.realized(),
      installments: this.plan.count(),
      invoicePeriod: this.isCredit() ? this.invoiceMonth() || null : null,
      plannedMonth: this.choosesMonth() && !this.date() ? this.plannedMonth() || null : null,
      installmentAmounts: this.plan.customAmounts(),
      group: this.realized() ? this.group() : null,
    };
    this.submission.send(
      editing ? this.expensesApi.update(editing, changes) : this.expensesApi.create(changes),
      () => this.saved.emit(),
    );
  }

  private apply(draft: NewExpense): void {
    this.amountCents.set(toCents(draft.amount));
    this.name.set(draft.name);
    this.realized.set(draft.realized);
    this.date.set(this.copying() ? '' : (draft.date ?? ''));
    this.invoiceMonth.set(this.copying() ? '' : (draft.invoicePeriod ?? ''));
    this.plannedMonth.set(this.copying() ? '' : (draft.plannedMonth ?? ''));
    this.category.set(draft.category);
    this.description.set(draft.description ?? '');
    this.group.set(this.copying() ? null : draft.group);
    this.plan.load(draft.installments, draft.installmentAmounts?.map(toCents) ?? null);
  }
}
