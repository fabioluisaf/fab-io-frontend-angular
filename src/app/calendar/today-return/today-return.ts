import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideArrowLeft, LucideArrowRight } from '@lucide/angular';
import { TodaySide } from '../period-turner/period-turner';

@Component({
  selector: 'app-today-return',
  imports: [LucideArrowLeft, LucideArrowRight],
  templateUrl: './today-return.html',
  styleUrl: './today-return.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodayReturn {
  readonly side = input.required<TodaySide>();
  readonly returned = output<void>();
}
