import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { LucideMinus, LucidePlus } from '@lucide/angular';
import { uniqueId } from '../../shared/unique-id';
import { RoutineStep, stepTarget, targetLabel, targetStep } from '../stretch';

@Component({
  selector: 'app-target-form',
  imports: [LucideMinus, LucidePlus],
  templateUrl: './target-form.html',
  styleUrl: './target-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TargetForm {
  readonly step = input.required<RoutineStep>();
  readonly saving = input(false);
  readonly failed = input(false);
  readonly saved = output<number | null>();

  protected readonly labelId = uniqueId('meta-rotina');
  protected readonly target = linkedSignal(() => this.step().target);
  protected readonly increment = computed(() => targetStep(this.step().stretch.measure));
  protected readonly text = computed(() => {
    const { measure, sides } = this.step().stretch;
    return targetLabel(measure, sides, this.target());
  });
  protected readonly catalogText = computed(() => {
    const { measure, sides, target } = this.step().stretch;
    return targetLabel(measure, sides, target);
  });

  protected change(direction: 1 | -1): void {
    this.target.update((current) => stepTarget(current, this.increment(), direction));
  }

  protected save(event: Event): void {
    event.preventDefault();
    const target = this.target();
    this.saved.emit(target === this.step().stretch.target ? null : target);
  }
}
