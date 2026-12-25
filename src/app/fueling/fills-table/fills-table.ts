import { CurrencyPipe, DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ActionsMenu } from '../../shared/actions-menu/actions-menu';
import { Fill } from '../fueling';

@Component({
  selector: 'app-fills-table',
  imports: [ActionsMenu, CurrencyPipe, DatePipe, DecimalPipe, PercentPipe],
  templateUrl: './fills-table.html',
  styleUrl: './fills-table.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FillsTable {
  readonly fills = input.required<readonly Fill[]>();
  readonly editRequested = output<Fill>();
  readonly deleteRequested = output<Fill>();
}
