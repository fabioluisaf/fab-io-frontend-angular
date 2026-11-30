import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideCalendar, LucideCreditCard } from '@lucide/angular';
import { todayIsoDate } from '../../shared/iso-date';
import { isCreditCard, mostUsedFirst, PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodPicker } from '../../payment-methods/payment-method-picker/payment-method-picker';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { DateField } from '../../shared/date-field/date-field';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { centsFormatter, centsFromInput, moveCaretToEnd, toCents } from '../../shared/amount-input';
import { PlannedGroup } from '../planned-group';
import { PlannedGroupsApi } from '../planned-groups-api';
import { valueOr } from '../../shared/resource-value';
import { uniqueId } from '../../shared/unique-id';
import { checkedValue } from '../../shared/input-value';
import { formSubmission, hasErrors } from '../../shared/form-submission';

export type ApplyDestination = 'invoice' | 'date';

interface ReviewItem {
  key: number;
  selected: boolean;
  amountCents: number;
}

@Component({
  selector: 'app-apply-group-form',
  imports: [DateField, LucideCalendar, LucideCreditCard, PaymentMethodPicker, SegmentedSelector],
  templateUrl: './apply-group-form.html',
  styleUrl: './apply-group-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplyGroupForm {
  protected readonly checkedValue = checkedValue;
  private readonly api = inject(PlannedGroupsApi);
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);
  protected readonly formatCents = centsFormatter();

  readonly group = input.required<PlannedGroup>();
  readonly applied = output<number>();

  protected readonly id = uniqueId('aplicar');
  protected readonly destinationOptions: SelectorOption<ApplyDestination>[] = [
    { value: 'invoice', label: 'Fatura' },
    { value: 'date', label: 'Data' },
  ];

  private readonly methods = rxResource({ stream: () => this.paymentMethodsApi.list() });
  protected readonly methodsFailed = computed(() => this.methods.status() === 'error');

  protected readonly destination = signal<ApplyDestination>('invoice');
  protected readonly invoiceMonth = signal('');
  protected readonly date = signal(todayIsoDate());
  protected readonly submission = formSubmission();

  protected readonly visibleMethods = computed(() => {
    const methods = mostUsedFirst(valueOr(this.methods, []));
    return this.destination() === 'invoice' ? methods.filter(isCreditCard) : methods;
  });
  protected readonly methodId = linkedSignal<PaymentMethod[], string | null>({
    source: () => this.visibleMethods(),
    computation: (methods, previous) =>
      methods.find(({ id }) => id === previous?.value)?.id ?? methods[0]?.id ?? null,
  });

  protected readonly review = linkedSignal<PlannedGroup, ReviewItem[]>({
    source: () => this.group(),
    computation: (group) =>
      group.items.map((item, key) => ({
        key,
        selected: true,
        amountCents: toCents(item.amount),
      })),
  });
  protected readonly selectedCount = computed(
    () => this.review().filter(({ selected }) => selected).length,
  );
  protected readonly selectedTotal = computed(() =>
    this.formatCents(
      this.review()
        .filter(({ selected }) => selected)
        .reduce((sum, { amountCents }) => sum + amountCents, 0),
    ),
  );

  protected readonly errors = computed(() => ({
    method: this.methodError(),
    target: this.targetError(),
    items: this.itemsError(),
  }));

  protected errorFor(field: 'method' | 'target' | 'items'): string | null {
    return this.submission.submitted() ? this.errors()[field] : null;
  }

  private methodError(): string | null {
    if (this.methodId()) {
      return null;
    }
    return this.destination() === 'invoice'
      ? 'Cadastre um cartão de crédito para lançar numa fatura.'
      : 'Escolha o método de pagamento.';
  }

  private targetError(): string | null {
    if (this.destination() === 'invoice') {
      return this.invoiceMonth() ? null : 'Escolha o mês da fatura.';
    }
    return this.date() ? null : 'Escolha a data.';
  }

  private itemsError(): string | null {
    if (this.selectedCount() === 0) {
      return 'Marque pelo menos um gasto.';
    }
    return this.review().some(({ selected, amountCents }) => selected && amountCents === 0)
      ? 'Informe o valor dos gastos marcados.'
      : null;
  }

  protected toggleItem(index: number, selected: boolean): void {
    this.review.update((items) =>
      items.map((item, position) => (position === index ? { ...item, selected } : item)),
    );
  }

  protected onAmountInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const cents = centsFromInput(input.value);
    this.review.update((items) =>
      items.map((item, position) => (position === index ? { ...item, amountCents: cents } : item)),
    );
    input.value = this.formatCents(cents);
  }

  protected readonly moveCaretToEnd = moveCaretToEnd;

  protected save(event: Event): void {
    this.submission.start(event);
    const method = this.methodId();
    if (hasErrors(this.errors()) || !method) {
      this.submission.focusFirstError();
      return;
    }
    const groupItems = this.group().items;
    const items = this.review()
      .filter(({ selected }) => selected)
      .map(({ key, amountCents }) => ({ ...groupItems[key], amount: amountCents / 100 }));
    const toInvoice = this.destination() === 'invoice';
    this.submission.send(
      this.api.apply(this.group().id, {
        paymentMethodId: method,
        date: toInvoice ? null : this.date(),
        invoicePeriod: toInvoice ? this.invoiceMonth() : null,
        items,
      }),
      () => this.applied.emit(items.length),
    );
  }
}
