import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { LucideMinus, LucidePlus } from '@lucide/angular';
import { SegmentedSelector } from '../../shared/segmented-selector/segmented-selector';
import { uniqueId } from '../../shared/unique-id';
import {
  Measure,
  MEASURE_OPTIONS,
  Sides,
  SIDES_OPTIONS,
  stepTarget,
  targetLabel,
  targetStep,
} from '../stretch';

@Component({
  selector: 'app-goal-fields',
  imports: [LucideMinus, LucidePlus, SegmentedSelector],
  templateUrl: './goal-fields.html',
  styles: ':host { display: contents; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GoalFields {
  readonly measure = model.required<Measure>();
  readonly sides = model.required<Sides>();
  readonly target = model.required<number>();
  readonly scope = input('');
  readonly hint = input<string | null>(null);

  protected readonly labelId = uniqueId('meta');
  protected readonly measureOptions = MEASURE_OPTIONS;
  protected readonly sidesOptions = SIDES_OPTIONS;
  protected readonly increment = computed(() => targetStep(this.measure()));
  protected readonly text = computed(() =>
    targetLabel(this.measure(), this.sides(), this.target()),
  );

  protected change(direction: 1 | -1): void {
    this.target.update((current) => stepTarget(current, this.increment(), direction));
  }
}
