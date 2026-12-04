import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { Measure, Sides, sidesLabel, Stretch, targetLabel } from '../stretch';

@Component({
  selector: 'app-stretch-card',
  imports: [LucideCheck],
  templateUrl: './stretch-card.html',
  styleUrl: './stretch-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StretchCard {
  readonly stretch = input.required<Stretch>();
  readonly areaName = input('');
  readonly measure = input<Measure | null>(null);
  readonly sides = input<Sides | null>(null);
  readonly target = input<number | null>(null);
  readonly customTarget = input(false);
  readonly position = input<number | null>(null);
  readonly done = input(false);

  protected readonly imageFailed = signal(false);
  protected readonly sidesText = computed(() => sidesLabel(this.sides() ?? this.stretch().sides));
  protected readonly targetText = computed(() => {
    const stretch = this.stretch();
    return targetLabel(
      this.measure() ?? stretch.measure,
      this.sides() ?? stretch.sides,
      this.target() ?? stretch.target,
    );
  });
}
