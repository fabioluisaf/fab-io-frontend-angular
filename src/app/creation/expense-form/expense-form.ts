import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  LucideCheck,
  LucideChevronDown,
  LucideClock,
  LucideMinus,
  LucidePlus,
} from '@lucide/angular';
import { Expense, ExpenseKind, NewExpense } from '../../expenses/expense';
import { ExpensesApi } from '../../expenses/expenses-api';
import { isCreditCard, mostUsedFirst, PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodPicker } from '../../payment-methods/payment-method-picker/payment-method-picker';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { DateField } from '../../shared/date-field/date-field';
import { DragScroll } from '../../shared/drag-scroll';
import { HorizontalWheelScroll } from '../../shared/horizontal-wheel-scroll';
import { matchesText } from '../../shared/text-search';
import { isEvenSplit, splitEvenly } from './installment-split';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { valueOr } from '../../shared/resource-value';
import { uniqueId } from '../../shared/unique-id';
import { textValue } from '../../shared/input-value';
import {
  centsFormatter,
  centsFromInput,
  moveCaretToEnd,
  placeCaretAtEnd,
  toCents,
} from '../../shared/amount-input';
import { todayIsoDate } from '../../shared/iso-date';
import { formSubmission, hasErrors, MAX_TEXT_LENGTH } from '../../shared/form-submission';

const MAX_INSTALLMENTS = 1000;

type Field = 'amount' | 'name' | 'method' | 'date' | 'category';

@Component({
  selector: 'app-expense-form',
  imports: [
    CurrencyPipe,
    DateField,
    DragScroll,
    HorizontalWheelScroll,
    LucideCheck,
    LucideChevronDown,
    LucideClock,
    LucideMinus,
    LucidePlus,
    PaymentMethodPicker,
    SegmentedSelector,
  ],
  templateUrl: './expense-form.html',
  styleUrl: './expense-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpenseForm {
  protected readonly textValue = textValue;
  protected readonly moveCaretToEnd = moveCaretToEnd;
  private readonly expensesApi = inject(ExpensesApi);
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly formatCents = centsFormatter();

  readonly expense = input<Expense | null>(null);
  readonly copyOf = input<Expense | null>(null);
  readonly saved = output<void>();

  protected readonly id = uniqueId('gasto');
  protected readonly kindOptions: SelectorOption<ExpenseKind>[] = [
    { value: 'realized', label: 'Realizado' },
    { value: 'planned', label: 'Planejado' },
  ];

  private readonly methods = rxResource({ stream: () => this.paymentMethodsApi.list() });
  private readonly categories = rxResource({ stream: () => this.expensesApi.listCategories() });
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
  protected readonly kind = signal<ExpenseKind>('realized');
  protected readonly date = signal(todayIsoDate());
  protected readonly installments = signal(1);
  protected readonly invoiceMonth = signal('');
  protected readonly category = signal('');
  protected readonly description = signal('');
  protected readonly submission = formSubmission();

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
  protected readonly allCategories = computed(() =>
    [...valueOr(this.categories, [])].sort((a, b) =>
      a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }),
    ),
  );

  protected readonly suggestedCategories = computed(() =>
    this.allCategories().filter((option) => matchesText(option, this.category())),
  );

  protected readonly amountText = computed(() => this.formatCents(this.amountCents()));
  protected readonly isCredit = computed(() => this.selectedMethod()?.paymentType === 'CREDITO');
  protected readonly installmentsAvailable = computed(() =>
    this.editing() ? this.editingPurchase() : this.isCredit(),
  );
  protected readonly effectiveInstallments = computed(() =>
    this.installmentsAvailable() ? this.installments() : 1,
  );
  protected readonly visibleMethods = computed(() =>
    this.editingPurchase() || this.effectiveInstallments() > 1
      ? this.methodsByUsage().filter(isCreditCard)
      : this.methodsByUsage(),
  );
  protected readonly dateOptional = computed(
    () => this.kind() === 'planned' && this.effectiveInstallments() === 1 && this.isCredit(),
  );
  protected readonly installmentAmount = computed(
    () => this.amountCents() / 100 / this.effectiveInstallments(),
  );
  private readonly customParcelCents = signal<number[] | null>(null);
  protected readonly parcelCents = computed(() => {
    const count = this.effectiveInstallments();
    const custom = this.customParcelCents();
    return custom?.length === count ? custom : splitEvenly(this.amountCents(), count);
  });
  protected readonly parcelsAdjusted = computed(
    () => this.customParcelCents()?.length === this.effectiveInstallments(),
  );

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
  private caretToEndOnClick = false;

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
      return 'Informe a data do gasto.';
    }
    return this.invoiceMonth() ? null : 'Informe a data ou o mês da fatura.';
  }

  protected errorFor(field: Field): string | null {
    return this.submission.submitted() ? this.errors()[field] : null;
  }

  protected onAmountInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.amountCents.set(centsFromInput(input.value));
    this.customParcelCents.set(null);
    input.value = this.amountText();
  }

  protected onParcelInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const parcels = [...this.parcelCents()];
    parcels[index] = centsFromInput(input.value);
    this.customParcelCents.set(parcels);
    this.amountCents.set(parcels.reduce((sum, cents) => sum + cents, 0));
    input.value = this.formatCents(parcels[index]);
  }

  protected splitParcelsEvenly(): void {
    this.customParcelCents.set(null);
  }

  protected onAmountPointerDown(event: PointerEvent): void {
    this.caretToEndOnClick = event.target !== this.host.ownerDocument.activeElement;
  }

  protected onAmountClick(event: MouseEvent): void {
    if (this.caretToEndOnClick) {
      this.caretToEndOnClick = false;
      placeCaretAtEnd(event.target as HTMLInputElement);
    }
  }

  protected changeInstallments(step: number): void {
    this.installments.update((count) => Math.min(MAX_INSTALLMENTS, Math.max(1, count + step)));
    this.customParcelCents.set(null);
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
      realized: this.kind() === 'realized',
      installments: this.effectiveInstallments(),
      invoicePeriod: this.isCredit() ? this.invoiceMonth() || null : null,
      installmentAmounts: this.parcelsAdjusted()
        ? this.parcelCents().map((cents) => cents / 100)
        : null,
    };
    this.submission.send(
      editing ? this.expensesApi.update(editing, changes) : this.expensesApi.create(changes),
      () => this.saved.emit(),
    );
  }

  private apply(draft: NewExpense): void {
    this.amountCents.set(toCents(draft.amount));
    this.name.set(draft.name);
    this.kind.set(draft.realized ? 'realized' : 'planned');
    this.date.set(this.copying() ? '' : (draft.date ?? ''));
    this.installments.set(draft.installments);
    this.invoiceMonth.set(this.copying() ? '' : (draft.invoicePeriod ?? ''));
    this.category.set(draft.category);
    this.description.set(draft.description ?? '');
    const parcels = draft.installmentAmounts?.map(toCents) ?? null;
    this.customParcelCents.set(
      parcels && parcels.length > 1 && !isEvenSplit(parcels) ? parcels : null,
    );
  }
}
