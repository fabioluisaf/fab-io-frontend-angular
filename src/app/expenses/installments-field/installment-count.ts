import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { InstallmentPlan } from './installment-plan';

const LISTED_INSTALLMENTS = 48;

@Component({
  selector: 'app-installment-count',
  imports: [LucideChevronDown],
  templateUrl: './installment-count.html',
  styleUrl: './installment-count.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstallmentCount {
  readonly plan = input.required<InstallmentPlan>();

  protected readonly options = computed(() => {
    const last = Math.max(LISTED_INSTALLMENTS, this.plan().count());
    return Array.from({ length: last }, (_, index) => index + 1);
  });

  protected choose(event: Event): void {
    this.plan().setCount(Number((event.target as HTMLSelectElement).value));
  }
}
