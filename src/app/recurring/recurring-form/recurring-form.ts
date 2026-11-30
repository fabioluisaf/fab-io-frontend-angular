import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideMinus, LucidePlus } from '@lucide/angular';
import { CategoryField } from '../../expenses/category-field/category-field';
import { mostUsedFirst, PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodPicker } from '../../payment-methods/payment-method-picker/payment-method-picker';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { AmountField } from '../../shared/amount-field/amount-field';
import { toCents } from '../../shared/amount-input';
import { DateField } from '../../shared/date-field/date-field';
import { formSubmission, hasErrors, MAX_TEXT_LENGTH } from '../../shared/form-submission';
import { checkedValue, textValue } from '../../shared/input-value';
import { todayIsoDate } from '../../shared/iso-date';
import { valueOr } from '../../shared/resource-value';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { uniqueId } from '../../shared/unique-id';
import {
  describeFrequency,
  FREQUENCIES,
  Frequency,
  FREQUENCY_LABELS,
  NewRecurring,
  Recurring,
  RecurringSuggestion,
} from '../recurring';
import { RecurringApi } from '../recurring-api';

const MAX_INTERVAL = 99;

type AmountKind = 'fixed' | 'estimated';
type Field = 'amount' | 'name' | 'method' | 'category' | 'start' | 'end';

@Component({
  selector: 'app-recurring-form',
  imports: [
    AmountField,
    CategoryField,
    DateField,
    LucideMinus,
    LucidePlus,
    PaymentMethodPicker,
    SegmentedSelector,
  ],
  templateUrl: './recurring-form.html',
  styleUrl: './recurring-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecurringForm {
  protected readonly textValue = textValue;
  protected readonly checkedValue = checkedValue;
  private readonly api = inject(RecurringApi);
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);
  private readonly today = todayIsoDate();

  readonly recurring = input<Recurring | null>(null);
  readonly suggestion = input<RecurringSuggestion | null>(null);
  readonly saved = output<void>();

  protected readonly id = uniqueId('recorrente');
  protected readonly maxTextLength = MAX_TEXT_LENGTH;
  protected readonly amountKinds: SelectorOption<AmountKind>[] = [
    { value: 'fixed', label: 'Valor fixo' },
    { value: 'estimated', label: 'Estimado' },
  ];
  protected readonly frequencies: SelectorOption<Frequency>[] = FREQUENCIES.map((value) => ({
    value,
    label: FREQUENCY_LABELS[value],
  }));

  private readonly methods = rxResource({ stream: () => this.paymentMethodsApi.list() });
  protected readonly methodsFailed = computed(() => this.methods.status() === 'error');
  protected readonly methodsByUsage = computed(() => mostUsedFirst(valueOr(this.methods, [])));

  private readonly source = computed(() => this.recurring() ?? this.suggestion());
  protected readonly editing = computed(() => this.recurring() !== null);
  protected readonly cents = linkedSignal(() => toCents(this.source()?.amount ?? 0));
  protected readonly amountKind = linkedSignal<AmountKind>(() =>
    this.source()?.estimated ? 'estimated' : 'fixed',
  );
  protected readonly name = linkedSignal(() => this.source()?.name ?? '');
  protected readonly category = linkedSignal(() => this.source()?.category ?? '');
  protected readonly description = linkedSignal(() => this.recurring()?.description ?? '');
  protected readonly frequency = linkedSignal<Frequency>(
    () => this.source()?.frequency ?? 'MENSAL',
  );
  protected readonly interval = linkedSignal(() => this.recurring()?.interval ?? 1);
  private readonly initialStart = computed(
    () => this.source()?.nextDate ?? this.recurring()?.start ?? this.today,
  );
  protected readonly start = linkedSignal(() => this.initialStart());
  protected readonly end = linkedSignal(() => this.recurring()?.end ?? '');
  protected readonly automatic = linkedSignal(() => this.recurring()?.automatic ?? true);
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
  protected readonly frequencyText = computed(() =>
    describeFrequency(this.frequency(), this.interval()),
  );
  private readonly scheduleChanged = computed(() => {
    const recurring = this.recurring();
    return (
      !recurring ||
      recurring.frequency !== this.frequency() ||
      recurring.interval !== this.interval() ||
      this.start() !== this.initialStart()
    );
  });
  protected readonly startHint = computed(() => {
    if (this.editing()) {
      return this.scheduleChanged()
        ? 'A repetição recomeça nessa data. Pendências de datas anteriores deixam de aparecer.'
        : '';
    }
    return this.start() && this.start() < this.today
      ? 'As datas que já passaram não serão lançadas.'
      : '';
  });

  protected readonly errors = computed<Record<Field, string | null>>(() => ({
    amount: this.cents() === 0 ? 'Informe o valor.' : null,
    name: this.name().trim() ? null : 'Informe o nome do gasto.',
    method: this.methodId() ? null : 'Escolha o método de pagamento.',
    category: this.category().trim() ? null : 'Informe a categoria.',
    start: this.startError(),
    end:
      this.end() && this.end() < this.savedStart() ? 'O fim precisa ser depois do início.' : null,
  }));

  protected errorFor(field: Field): string | null {
    return this.submission.submitted() ? this.errors()[field] : null;
  }

  protected changeInterval(step: number): void {
    this.interval.update((interval) => Math.min(MAX_INTERVAL, Math.max(1, interval + step)));
  }

  protected save(event: Event): void {
    this.submission.start(event);
    const paymentMethodId = this.methodId();
    if (hasErrors(this.errors()) || !paymentMethodId) {
      this.submission.focusFirstError();
      return;
    }
    const changes: NewRecurring = {
      name: this.name().trim(),
      amount: this.cents() / 100,
      estimated: this.estimated(),
      category: this.category().trim(),
      paymentMethodId,
      description: this.description().trim() || null,
      frequency: this.frequency(),
      interval: this.interval(),
      start: this.savedStart(),
      end: this.end() || null,
      automatic: !this.estimated() && this.automatic(),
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
      return 'Informe a data.';
    }
    return this.editing() && this.scheduleChanged() && this.start() < this.today
      ? 'A próxima data não pode estar no passado.'
      : null;
  }
}
