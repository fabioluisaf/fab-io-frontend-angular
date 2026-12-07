import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { LucideMinus, LucidePlus } from '@lucide/angular';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { InstallmentPlan } from './installment-plan';

type Payment = 'single' | 'installments';

const COMMON_COUNTS = [2, 3, 4, 5, 6, 10, 12];
const FIRST_INSTALLMENTS = 2;

@Component({
  selector: 'app-installment-count',
  imports: [LucideMinus, LucidePlus, SegmentedSelector],
  templateUrl: './installment-count.html',
  styleUrl: './installment-count.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstallmentCount {
  readonly plan = input.required<InstallmentPlan>();

  protected readonly counts = COMMON_COUNTS;
  protected readonly minimum = FIRST_INSTALLMENTS;
  protected readonly paymentOptions: SelectorOption<Payment>[] = [
    { value: 'single', label: 'À vista' },
    { value: 'installments', label: 'Parcelado' },
  ];
  protected readonly payment = computed<Payment>(() =>
    this.plan().count() > 1 ? 'installments' : 'single',
  );
  private readonly otherChosen = signal(false);
  protected readonly other = computed(
    () => this.otherChosen() || !COMMON_COUNTS.includes(this.plan().count()),
  );

  protected choosePayment(payment: Payment): void {
    this.otherChosen.set(false);
    this.plan().setCount(payment === 'single' ? 1 : FIRST_INSTALLMENTS);
  }

  protected chooseCount(count: number): void {
    this.otherChosen.set(false);
    this.plan().setCount(count);
  }

  protected chooseOther(): void {
    this.otherChosen.set(true);
  }

  protected step(delta: number): void {
    this.plan().setCount(Math.max(FIRST_INSTALLMENTS, this.plan().count() + delta));
  }

  protected type(event: Event): void {
    const field = event.target as HTMLInputElement;
    const digits = field.value.replace(/\D/g, '');
    field.value = digits;
    if (digits !== '') {
      this.plan().setCount(Math.max(FIRST_INSTALLMENTS, Number(digits)));
    }
  }

  protected settle(event: Event): void {
    (event.target as HTMLInputElement).value = String(this.plan().count());
  }
}
