import { CurrencyPipe, formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  output,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { CategoryField } from '../../expenses/category-field/category-field';
import { ExpensesApi } from '../../expenses/expenses-api';
import { installmentPlan } from '../../expenses/installments-field/installment-plan';
import { InstallmentCount } from '../../expenses/installments-field/installment-count';
import { InstallmentsField } from '../../expenses/installments-field/installments-field';
import { InvoiceMonthField } from '../../expenses/invoice-month-field/invoice-month-field';
import { isCreditCard, mostUsedFirst, PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodPicker } from '../../payment-methods/payment-method-picker/payment-method-picker';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { GroupField } from '../../planning/group-field/group-field';
import { AmountField } from '../../shared/amount-field/amount-field';
import { toCents } from '../../shared/amount-input';
import { DateField } from '../../shared/date-field/date-field';
import { DateRow } from '../../shared/date-field/date-row';
import { formSubmission, hasErrors, MAX_TEXT_LENGTH } from '../../shared/form-submission';
import { textValue } from '../../shared/input-value';
import { todayIsoDate } from '../../shared/iso-date';
import { valueOr } from '../../shared/resource-value';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { uniqueId } from '../../shared/unique-id';
import {
  firstWeeklyDate,
  NewRecurring,
  Recurring,
  RecurringSuggestion,
  Repetition,
  Weekday,
  weekdayOf,
} from '../recurring';
import { RecurringApi } from '../recurring-api';
import { ScheduleFields } from '../schedule-fields/schedule-fields';

type AmountKind = 'fixed' | 'estimated';
type Field = 'amount' | 'name' | 'method' | 'category' | 'start' | 'end';

@Component({
  selector: 'app-recurring-form',
  imports: [
    AmountField,
    CategoryField,
    CurrencyPipe,
    DateField,
    DateRow,
    GroupField,
    InstallmentCount,
    InstallmentsField,
    InvoiceMonthField,
    PaymentMethodPicker,
    ScheduleFields,
    SegmentedSelector,
  ],
  templateUrl: './recurring-form.html',
  styleUrl: './recurring-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecurringForm {
  protected readonly textValue = textValue;
  private readonly api = inject(RecurringApi);
  private readonly expensesApi = inject(ExpensesApi);
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);
  private readonly locale = inject(LOCALE_ID);
  private readonly today = todayIsoDate();

  readonly recurring = input<Recurring | null>(null);
  readonly copyOf = input<Recurring | null>(null);
  readonly suggestion = input<RecurringSuggestion | null>(null);
  readonly initialDate = input<string | null>(null);
  readonly onlyRecurring = input(false);
  readonly initialMonth = input<string | null>(null);
  readonly saved = output<void>();
  readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  protected readonly id = uniqueId('recorrente');
  protected readonly maxTextLength = MAX_TEXT_LENGTH;
  protected readonly amountKinds: SelectorOption<AmountKind>[] = [
    { value: 'fixed', label: 'Valor fixo' },
    { value: 'estimated', label: 'Estimado' },
  ];

  private readonly methods = rxResource({ stream: () => this.paymentMethodsApi.list() });
  protected readonly methodsFailed = computed(() => this.methods.status() === 'error');
  protected readonly methodsByUsage = computed(() => mostUsedFirst(valueOr(this.methods, [])));

  private readonly original = computed(() => this.recurring() ?? this.copyOf());
  private readonly source = computed(() => this.original() ?? this.suggestion());
  protected readonly editing = computed(() => this.recurring() !== null);
  protected readonly copying = computed(() => !this.editing() && this.copyOf() !== null);
  protected readonly cents = linkedSignal(() => toCents(this.source()?.amount ?? 0));
  protected readonly amountKind = linkedSignal<AmountKind>(() =>
    this.source()?.estimated ? 'estimated' : 'fixed',
  );
  protected readonly name = linkedSignal(() => this.source()?.name ?? '');
  protected readonly category = linkedSignal(() => this.source()?.category ?? '');
  protected readonly description = linkedSignal(() => this.original()?.description ?? '');
  protected readonly group = linkedSignal(() => this.original()?.group ?? '');
  protected readonly repetition = linkedSignal<Repetition>(
    () => this.source()?.frequency ?? (this.onlyRecurring() ? 'MENSAL' : 'UMA_VEZ'),
  );
  protected readonly interval = linkedSignal(() => this.original()?.interval ?? 1);
  private readonly initialStart = computed(() =>
    this.copying() || this.initialMonth()
      ? ''
      : (this.source()?.nextDate ?? this.recurring()?.start ?? this.initialDate() ?? this.today),
  );
  protected readonly start = linkedSignal(() => this.initialStart());
  private readonly pickedWeekdays = linkedSignal<readonly Weekday[]>(
    () => this.original()?.weekdays ?? [],
  );
  protected readonly weekdays = computed<readonly Weekday[]>(() => {
    const picked = this.pickedWeekdays();
    return picked.length > 0 ? picked : [weekdayOf(this.start() || this.today)];
  });
  protected readonly end = linkedSignal(() => this.recurring()?.end ?? '');
  protected readonly methodId = linkedSignal<
    { methods: PaymentMethod[]; preferred: string | undefined },
    string | null
  >({
    source: () => ({
      methods: this.methodsByUsage(),
      preferred: this.source()?.paymentMethodId,
    }),
    computation: ({ methods, preferred }, previous) => {
      const wanted = previous?.value ?? preferred;
      return methods.find(({ id }) => id === wanted)?.id ?? methods[0]?.id ?? null;
    },
  });
  protected readonly submission = formSubmission();

  protected readonly estimated = computed(() => this.amountKind() === 'estimated');
  protected readonly once = computed(() => this.repetition() === 'UMA_VEZ');
  protected readonly onceOnCredit = computed(() => {
    const method = this.methodsByUsage().find(({ id }) => id === this.methodId());
    return this.once() && !!method && isCreditCard(method);
  });
  protected readonly plan = installmentPlan(this.cents, this.onceOnCredit);
  protected readonly invoiceMonth = linkedSignal(() => this.initialMonth() ?? '');
  protected readonly plannedMonth = linkedSignal(() => this.initialMonth() ?? '');
  protected readonly dateOptional = computed(() => this.once() && this.plan.count() === 1);
  protected readonly choosesMonth = computed(
    () => this.once() && !this.onceOnCredit() && !this.start(),
  );
  protected readonly visibleMethods = computed(() =>
    this.plan.count() > 1 ? this.methodsByUsage().filter(isCreditCard) : this.methodsByUsage(),
  );
  private readonly weekly = computed(() => this.repetition() === 'SEMANAL');
  private readonly scheduleChanged = computed(() => {
    const recurring = this.recurring();
    return (
      recurring?.frequency !== this.repetition() ||
      recurring.interval !== this.interval() ||
      (this.weekly() && recurring.weekdays.join() !== this.weekdays().join()) ||
      this.start() !== this.initialStart()
    );
  });
  protected readonly startLabel = computed(() => {
    if (this.once()) {
      return 'Data';
    }
    return this.editing() ? 'Próxima data' : 'Primeira data';
  });
  private readonly firstDateHint = computed(() => {
    const start = this.start();
    if (!start || !this.weekly()) {
      return '';
    }
    const first = firstWeeklyDate(start, this.interval(), this.weekdays());
    return first === start
      ? ''
      : `A primeira vez será ${formatDate(`${first}T00:00`, 'EEEE, dd/MM/y', this.locale)}.`;
  });
  protected readonly startHint = computed(() => {
    if (this.once()) {
      return '';
    }
    if (this.editing()) {
      return this.scheduleChanged()
        ? `A repetição recomeça nessa data. Pendências de datas anteriores deixam de aparecer. ${this.firstDateHint()}`.trim()
        : '';
    }
    return this.start() && this.start() < this.today
      ? 'As datas que já passaram não entram em Precisa de você.'
      : this.firstDateHint();
  });

  protected readonly errors = computed<Record<Field, string | null>>(() => ({
    amount: this.cents() === 0 ? 'Informe o valor.' : null,
    name: this.name().trim() ? null : 'Informe o nome do gasto.',
    method: this.methodId() ? null : 'Escolha o método de pagamento.',
    category: this.category().trim() ? null : 'Informe a categoria.',
    start: this.startError(),
    end: !this.once() && this.end() && this.end() < this.savedStart() ? 'Antes do início.' : null,
  }));

  protected errorFor(field: Field): string | null {
    return this.submission.submitted() ? this.errors()[field] : null;
  }

  protected changeWeekdays(weekdays: readonly Weekday[]): void {
    this.pickedWeekdays.set(weekdays);
  }

  protected save(event: Event): void {
    this.submission.start(event);
    const paymentMethodId = this.methodId();
    if (hasErrors(this.errors()) || !paymentMethodId) {
      this.submission.focusFirstError();
      return;
    }
    const details = {
      name: this.name().trim(),
      amount: this.cents() / 100,
      category: this.category().trim(),
      paymentMethodId,
      description: this.description().trim() || null,
      group: this.once() ? null : this.group().trim() || null,
    };
    const repetition = this.repetition();
    if (repetition === 'UMA_VEZ') {
      this.submission.send(
        this.expensesApi.create({
          ...details,
          date: this.start() || null,
          realized: false,
          installments: this.plan.count(),
          invoicePeriod: this.onceOnCredit() ? this.invoiceMonth() || null : null,
          plannedMonth: this.choosesMonth() ? this.plannedMonth() || null : null,
          installmentAmounts: this.plan.customAmounts(),
        }),
        () => this.saved.emit(),
      );
      return;
    }
    const changes: NewRecurring = {
      ...details,
      estimated: this.estimated(),
      frequency: repetition,
      interval: this.interval(),
      weekdays: this.weekly() ? this.weekdays() : [],
      start: this.savedStart(),
      end: this.end() || null,
    };
    const editing = this.recurring();
    this.submission.send(
      editing ? this.api.update(editing.id, changes) : this.api.create(changes),
      () => this.saved.emit(),
    );
  }

  private savedStart(): string {
    const recurring = this.recurring();
    return recurring && !this.scheduleChanged() ? recurring.start : this.start();
  }

  private startError(): string | null {
    if (!this.start()) {
      if (!this.dateOptional()) {
        return 'Informe a data.';
      }
      if (this.onceOnCredit()) {
        return this.invoiceMonth() ? null : 'Escolha data ou fatura.';
      }
      return this.plannedMonth() ? null : 'Escolha data ou mês.';
    }
    return this.editing() && this.scheduleChanged() && this.start() < this.today
      ? 'Já passou.'
      : null;
  }
}
