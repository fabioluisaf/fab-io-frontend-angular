import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { formSubmission } from '../../shared/form-submission';
import { textValue } from '../../shared/input-value';
import { NAME_MAX, Routine, RoutineItem } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

@Component({
  selector: 'app-new-routine-form',
  templateUrl: './new-routine-form.html',
  styleUrl: './new-routine-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewRoutineForm {
  private readonly api = inject(StretchingApi);
  private readonly store = inject(StretchingStore);

  readonly items = input<readonly RoutineItem[]>([]);
  readonly created = output<Routine>();
  readonly cancelled = output<void>();

  protected readonly textValue = textValue;
  protected readonly submission = formSubmission();
  protected readonly nameMax = NAME_MAX;
  protected readonly name = signal('');
  protected readonly nameError = computed(() =>
    this.submission.submitted() && !this.name().trim() ? 'Informe o nome da rotina.' : null,
  );

  protected create(event: Event): void {
    this.submission.start(event);
    const name = this.name().trim();
    if (!name) {
      this.submission.focusFirstError();
      return;
    }
    this.submission.send(this.api.createRoutine({ name, items: [...this.items()] }), (routine) => {
      this.store.routinesSaved();
      this.created.emit(routine);
    });
  }
}
