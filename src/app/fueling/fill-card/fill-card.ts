import { CurrencyPipe, DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ActionsMenu } from '../../shared/actions-menu/actions-menu';
import { Fill } from '../fueling';

@Component({
  selector: 'app-fill-card',
  imports: [ActionsMenu, CurrencyPipe, DatePipe, DecimalPipe, PercentPipe],
  templateUrl: './fill-card.html',
  styleUrl: './fill-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FillCard {
  readonly fill = input.required<Fill>();
  readonly editRequested = output<void>();
  readonly deleteRequested = output<void>();
}
