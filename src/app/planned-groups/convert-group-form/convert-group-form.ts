import { CurrencyPipe } from '@angular/common';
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
import { mostUsedFirst, PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodPicker } from '../../payment-methods/payment-method-picker/payment-method-picker';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { Frequency, Repetition, Weekday, weekdayOf } from '../../recurring/recurring';
import { RecurringApi } from '../../recurring/recurring-api';
import { ScheduleFields } from '../../recurring/schedule-fields/schedule-fields';
import { DateField } from '../../shared/date-field/date-field';
import { formSubmission } from '../../shared/form-submission';
import { checkedValue } from '../../shared/input-value';
import { todayIsoDate } from '../../shared/iso-date';
import { valueOr } from '../../shared/resource-value';
import { uniqueId } from '../../shared/unique-id';
import { PlannedGroup, PlannedGroupItem } from '../planned-group';

interface ConvertedItem extends PlannedGroupItem {
  key: number;
  selected: boolean;
  estimated: boolean;
  date: string;
}

@Component({
  selector: 'app-convert-group-form',
  imports: [CurrencyPipe, DateField, PaymentMethodPicker, ScheduleFields],
  templateUrl: './convert-group-form.html',
  styleUrl: './convert-group-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConvertGroupForm {
  protected readonly checkedValue = checkedValue;
  private readonly api = inject(RecurringApi);
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);

  readonly group = input.required<PlannedGroup>();
  readonly converted = output<void>();

  protected readonly id = uniqueId('converter');
  private readonly methods = rxResource({ stream: () => this.paymentMethodsApi.list() });
  protected readonly methodsByUsage = computed(() => mostUsedFirst(valueOr(this.methods, [])));
  protected readonly methodId = linkedSignal<PaymentMethod[], string | null>({
    source: () => this.methodsByUsage(),
    computation: (methods, previous) =>
      methods.find(({ id }) => id === previous?.value)?.id ?? methods[0]?.id ?? null,
  });
  protected readonly items = linkedSignal<ConvertedItem[]>(() =>
    this.group().items.map((item, key) => ({
      ...item,
      key,
      selected: item.amount > 0,
      estimated: true,
      date: todayIsoDate(),
    })),
  );
  protected readonly frequency = signal<Frequency>('MENSAL');
  protected readonly interval = signal(1);
  protected readonly weekdays = signal<readonly Weekday[]>([weekdayOf(todayIsoDate())]);
  protected readonly selected = computed(() =>
    this.items().filter(({ selected, amount }) => selected && amount > 0),
  );
  protected readonly deleteGroup = signal(true);
  protected readonly canDeleteGroup = computed(
    () => this.selected().length === this.items().length,
  );
  protected readonly submission = formSubmission();

  protected changeRepetition(repetition: Repetition): void {
    if (repetition !== 'UMA_VEZ') {
      this.frequency.set(repetition);
    }
  }

  protected change(key: number, changes: Partial<ConvertedItem>): void {
    this.items.update((items) =>
      items.map((item) => (item.key === key ? { ...item, ...changes } : item)),
    );
  }

  protected save(event: Event): void {
    this.submission.start(event);
    const paymentMethodId = this.methodId();
    const selected = this.selected();
    if (!paymentMethodId || selected.length === 0) {
      return;
    }
    this.submission.send(
      this.api.createFromGroup(
        selected.map(({ name, amount, category, description, estimated, date }) => ({
          name,
          amount,
          category,
          description,
          estimated,
          paymentMethodId,
          frequency: this.frequency(),
          interval: this.interval(),
          weekdays: this.frequency() === 'SEMANAL' ? this.weekdays() : [],
          start: date,
          end: null,
          automatic: !estimated,
          group: this.group().name,
        })),
        this.canDeleteGroup() && this.deleteGroup() ? this.group().id : null,
      ),
      () => this.converted.emit(),
    );
  }
}
