import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Fill } from '../fueling';

@Component({
  selector: 'app-fills-table',
  imports: [CurrencyPipe, DatePipe, DecimalPipe],
  templateUrl: './fills-table.html',
  styleUrl: './fills-table.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FillsTable {
  readonly fills = input.required<readonly Fill[]>();
  readonly selectedId = input<string | null>(null);
  readonly selected = output<Fill>();
}
