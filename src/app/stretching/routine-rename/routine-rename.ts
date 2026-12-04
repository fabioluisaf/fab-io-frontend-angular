import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LucideCheck, LucideX } from '@lucide/angular';
import { finalize } from 'rxjs';
import { Routine, routineItems } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

const NAME_MAX = 100;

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
  private readonly destroyRef = inject(DestroyRef);
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');

  readonly routine = input.required<Routine>();
  readonly large = input(false, { transform: booleanAttribute });
  readonly finished = output<void>();

  protected readonly nameMax = NAME_MAX;
  protected readonly name = linkedSignal(() => this.routine().name);
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);

  constructor() {
    afterNextRender(() => this.nameInput().nativeElement.select());
  }

  protected save(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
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
    this.saving.set(true);
    this.failed.set(false);
    this.api
      .updateRoutine(routine.id, { name, items: routineItems(routine) })
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.store.routinesSaved();
          this.finished.emit();
        },
        error: () => this.failed.set(true),
      });
  }
}
