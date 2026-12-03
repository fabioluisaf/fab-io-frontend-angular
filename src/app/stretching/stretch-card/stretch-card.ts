import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { Measure, sidesLabel, Stretch, targetLabel } from '../stretch';

@Component({
  selector: 'app-stretch-card',
  templateUrl: './stretch-card.html',
  styleUrl: './stretch-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StretchCard {
  readonly stretch = input.required<Stretch>();
  readonly areaName = input('');
  readonly measure = input<Measure | null>(null);
  readonly target = input<number | null>(null);
  readonly customTarget = input(false);
  readonly position = input<number | null>(null);

  protected readonly imageFailed = signal(false);
  protected readonly sides = computed(() => sidesLabel(this.stretch().sides));
  protected readonly targetText = computed(() => {
    const stretch = this.stretch();
    return targetLabel(
      this.measure() ?? stretch.measure,
      stretch.sides,
      this.target() ?? stretch.target,
    );
  });
}
