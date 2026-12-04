import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { GoalFields } from '../goal-fields/goal-fields';
import { Goal, Measure, RoutineStep, routineGoal, routineHint, Sides, targetFor } from '../stretch';

@Component({
  selector: 'app-target-form',
  imports: [GoalFields],
  templateUrl: './target-form.html',
  styleUrl: './target-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TargetForm {
  readonly step = input.required<RoutineStep>();
  readonly saving = input(false);
  readonly failed = input(false);
  readonly saved = output<Goal | null>();

  protected readonly measure = linkedSignal<Measure>(() => this.step().measure);
  protected readonly sides = linkedSignal<Sides>(() => this.step().sides);
  protected readonly target = linkedSignal(() => {
    const step = this.step();
    return targetFor(this.measure(), [step, step.stretch]);
  });
  protected readonly hint = computed(() => routineHint(this.step()));

  protected save(event: Event): void {
    event.preventDefault();
    const goal = { measure: this.measure(), sides: this.sides(), target: this.target() };
    this.saved.emit(routineGoal(this.step().stretch, goal));
  }
}
