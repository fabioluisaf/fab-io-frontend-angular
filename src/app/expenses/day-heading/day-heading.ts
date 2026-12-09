import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { DayLabelPipe } from '../day-label-pipe';

@Component({
  selector: 'app-day-heading',
  imports: [DayLabelPipe, LucidePlus],
  templateUrl: './day-heading.html',
  styleUrl: './day-heading.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DayHeading {
  readonly date = input.required<string | null>();
  readonly headingId = input<string | null>(null);
  readonly addLabel = input.required<string>();
  readonly add = output<void>();
}
