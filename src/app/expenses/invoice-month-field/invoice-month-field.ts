import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { DateField } from '../../shared/date-field/date-field';

@Component({
  selector: 'app-invoice-month-field',
  imports: [DateField],
  templateUrl: './invoice-month-field.html',
  styleUrl: './invoice-month-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceMonthField {
  readonly installments = input(1);
  readonly value = model('');

  protected readonly hint = computed(() => {
    if (!this.value()) {
      return null;
    }
    return this.installments() > 1
      ? 'Primeira parcela nesta fatura.'
      : 'Gasto lançado nesta fatura.';
  });
}
