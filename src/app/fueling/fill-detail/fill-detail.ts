import { CurrencyPipe, DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ActionsMenu } from '../../shared/actions-menu/actions-menu';
import { Fill } from '../fueling';

@Component({
  selector: 'app-fill-detail',
  imports: [ActionsMenu, CurrencyPipe, DatePipe, DecimalPipe, PercentPipe],
  templateUrl: './fill-detail.html',
  styleUrl: './fill-detail.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FillDetail {
  readonly fill = input.required<Fill>();
  readonly editRequested = output<void>();
  readonly deleteRequested = output<void>();
}
