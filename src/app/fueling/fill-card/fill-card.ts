import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideChevronRight } from '@lucide/angular';
import { Fill } from '../fueling';

@Component({
  selector: 'app-fill-card',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, LucideChevronRight],
  templateUrl: './fill-card.html',
  styleUrl: './fill-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FillCard {
  readonly fill = input.required<Fill>();
  readonly opened = output<void>();
}
