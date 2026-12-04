import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { LucideDynamicIcon, LucidePersonStanding } from '@lucide/angular';
import { Routine } from '../stretch';
import { coverIcon } from './cover-icons';

@Component({
  selector: 'app-routine-cover',
  imports: [LucideDynamicIcon],
  templateUrl: './routine-cover.html',
  styleUrl: './routine-cover.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class RoutineCover {
  readonly routine = input.required<Routine>();

  protected readonly imageFailed = linkedSignal({
    source: () => this.routine().coverUrl,
    computation: () => false,
  });
  protected readonly icon = computed(
    () => coverIcon(this.routine().icon)?.icon ?? LucidePersonStanding,
  );
}
