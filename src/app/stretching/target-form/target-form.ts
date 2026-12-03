import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { LucideMinus, LucidePlus } from '@lucide/angular';
import { SegmentedSelector } from '../../shared/segmented-selector/segmented-selector';
import { uniqueId } from '../../shared/unique-id';
import {
  Goal,
  Measure,
  MEASURE_OPTIONS,
  RoutineStep,
  stepTarget,
  targetFor,
  targetLabel,
  targetStep,
} from '../stretch';

@Component({
  selector: 'app-target-form',
  imports: [LucideMinus, LucidePlus, SegmentedSelector],
  templateUrl: './target-form.html',
  styleUrl: './target-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TargetForm {
  readonly step = input.required<RoutineStep>();
  readonly saving = input(false);
  readonly failed = input(false);
  readonly saved = output<Goal | null>();

  protected readonly labelId = uniqueId('meta-rotina');
  protected readonly measureOptions = MEASURE_OPTIONS;
  protected readonly measure = linkedSignal<Measure>(() => this.step().measure);
  protected readonly target = linkedSignal(() => {
    const step = this.step();
    return targetFor(this.measure(), [step, step.stretch]);
  });
  protected readonly increment = computed(() => targetStep(this.measure()));
  protected readonly text = computed(() =>
    targetLabel(this.measure(), this.step().stretch.sides, this.target()),
  );
  protected readonly catalogText = computed(() => {
    const { measure, sides, target } = this.step().stretch;
    return targetLabel(measure, sides, target);
  });

  protected change(direction: 1 | -1): void {
    this.target.update((current) => stepTarget(current, this.increment(), direction));
  }

  protected save(event: Event): void {
    event.preventDefault();
    const { stretch } = this.step();
    const goal = { measure: this.measure(), target: this.target() };
    const sameAsCatalog = goal.measure === stretch.measure && goal.target === stretch.target;
    this.saved.emit(sameAsCatalog ? null : goal);
  }
}
