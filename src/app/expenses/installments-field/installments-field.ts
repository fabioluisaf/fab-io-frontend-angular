import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideChevronDown, LucideMinus, LucidePlus } from '@lucide/angular';
import { centsFormatter, centsFromInput, moveCaretToEnd } from '../../shared/amount-input';
import { uniqueId } from '../../shared/unique-id';
import { InstallmentPlan } from './installment-plan';

@Component({
  selector: 'app-installments-field',
  imports: [LucideChevronDown, LucideMinus, LucidePlus],
  templateUrl: './installments-field.html',
  styleUrl: './installments-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstallmentsField {
  readonly plan = input.required<InstallmentPlan>();

  protected readonly id = uniqueId('parcelas');
  protected readonly moveCaretToEnd = moveCaretToEnd;
  protected readonly formatCents = centsFormatter();

  protected onParcelInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const cents = centsFromInput(input.value);
    this.plan().changeParcel(index, cents);
    input.value = this.formatCents(cents);
  }
}
