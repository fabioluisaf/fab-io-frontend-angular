import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-selection-total',
  imports: [CurrencyPipe],
  templateUrl: './selection-total.html',
  styleUrl: './selection-total.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'region', 'aria-label': 'Gastos selecionados' },
})
export class SelectionTotal {
  readonly count = input.required<number>();
  readonly total = input.required<number>();
  readonly cleared = output<void>();
}
