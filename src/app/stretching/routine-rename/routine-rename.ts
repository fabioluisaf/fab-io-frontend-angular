import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { LucideCheck, LucideX } from '@lucide/angular';
import { formSubmission } from '../../shared/form-submission';
import { textValue } from '../../shared/input-value';
import { NAME_MAX, Routine, routineItems } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

@Component({
  selector: 'app-routine-rename',
  imports: [LucideCheck, LucideX],
  templateUrl: './routine-rename.html',
  styleUrl: './routine-rename.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoutineRename {
  private readonly api = inject(StretchingApi);
  private readonly store = inject(StretchingStore);
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');

  readonly routine = input.required<Routine>();
  readonly large = input(false, { transform: booleanAttribute });
  readonly finished = output<void>();

  protected readonly textValue = textValue;
  protected readonly nameMax = NAME_MAX;
  protected readonly name = linkedSignal(() => this.routine().name);
  protected readonly submission = formSubmission({ releaseOnSuccess: true });

  constructor() {
    afterNextRender(() => this.nameInput().nativeElement.select());
  }

  protected save(event: Event): void {
    this.submission.start(event);
    const routine = this.routine();
    const name = this.name().trim();
    if (!name) {
      this.nameInput().nativeElement.focus();
      return;
    }
    if (name === routine.name) {
      this.finished.emit();
      return;
    }
    this.submission.send(
      this.api.updateRoutine(routine.id, { name, items: routineItems(routine) }),
      () => {
        this.store.routinesSaved();
        this.finished.emit();
      },
    );
  }
}
