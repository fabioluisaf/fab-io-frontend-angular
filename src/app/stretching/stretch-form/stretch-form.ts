import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { LucideMinus, LucidePlus } from '@lucide/angular';
import { Observable } from 'rxjs';
import { formSubmission, hasErrors } from '../../shared/form-submission';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { uniqueId } from '../../shared/unique-id';
import { Measure, Sides, stepTarget, Stretch, targetLabel, targetStep } from '../stretch';
import { StretchingApi } from '../stretching-api';

const MEASURE_OPTIONS: readonly SelectorOption<Measure>[] = [
  { value: 'time', label: 'Tempo' },
  { value: 'reps', label: 'Repetições' },
];
const SIDES_OPTIONS: readonly SelectorOption<Sides>[] = [
  { value: 'both', label: 'Completo' },
  { value: 'each', label: 'Unilateral' },
];
const NAME_MAX = 100;
const DESCRIPTION_MAX = 1000;

@Component({
  selector: 'app-stretch-form',
  imports: [LucideMinus, LucidePlus, SegmentedSelector],
  templateUrl: './stretch-form.html',
  styleUrl: './stretch-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StretchForm {
  private readonly api = inject(StretchingApi);

  readonly stretch = input.required<Stretch>();
  readonly saved = output<Stretch>();

  protected readonly submission = formSubmission();
  protected readonly measureOptions = MEASURE_OPTIONS;
  protected readonly sidesOptions = SIDES_OPTIONS;
  protected readonly nameMax = NAME_MAX;
  protected readonly descriptionMax = DESCRIPTION_MAX;

  protected readonly targetLabelId = uniqueId('meta-alongamento');
  protected readonly name = linkedSignal(() => this.stretch().name);
  protected readonly description = linkedSignal(() => this.stretch().description);
  protected readonly measure = linkedSignal<Measure>(() => this.stretch().measure);
  protected readonly sides = linkedSignal<Sides>(() => this.stretch().sides);
  protected readonly target = linkedSignal(() => this.stretch().target);

  protected readonly step = computed(() => targetStep(this.measure()));
  protected readonly targetText = computed(() =>
    targetLabel(this.measure(), this.sides(), this.target()),
  );
  protected readonly errors = computed(() => ({
    name: this.name().trim() ? null : 'Informe o nome.',
    description: this.description().trim() ? null : 'Informe a descrição.',
  }));

  protected changeTarget(direction: 1 | -1): void {
    this.target.update((current) => stepTarget(current, this.step(), direction));
  }

  protected submit(event: Event): void {
    this.submission.start(event);
    if (hasErrors(this.errors())) {
      this.submission.focusFirstError();
      return;
    }
    this.send(
      this.api.customize(this.stretch().code, {
        name: this.name().trim(),
        description: this.description().trim(),
        measure: this.measure(),
        sides: this.sides(),
        target: this.target(),
      }),
    );
  }

  protected restore(): void {
    this.send(this.api.restore(this.stretch().code));
  }

  private send(request: Observable<Stretch>): void {
    this.submission.send(request, (stretch) => this.saved.emit(stretch));
  }
}
