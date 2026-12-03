import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LucideCheck, LucidePlus } from '@lucide/angular';
import { timer } from 'rxjs';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { NewRoutineForm } from '../new-routine-form/new-routine-form';
import { Routine, RoutineItem, routineItems, routineSummary, Stretch } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

export const ADDED_CONFIRMATION_MS = 900;

@Component({
  selector: 'app-add-to-routine-sheet',
  imports: [BottomSheet, LucideCheck, LucidePlus, NewRoutineForm],
  templateUrl: './add-to-routine-sheet.html',
  styleUrl: './add-to-routine-sheet.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddToRoutineSheet {
  private readonly api = inject(StretchingApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sheet = viewChild.required(BottomSheet);
  protected readonly store = inject(StretchingStore);

  protected readonly stretch = signal<Stretch | null>(null);
  protected readonly creating = signal(false);
  protected readonly saving = signal<string | null>(null);
  protected readonly added = signal<string | null>(null);
  protected readonly failed = signal(false);
  protected readonly busy = computed(() => this.saving() !== null || this.added() !== null);
  protected readonly newItems = computed<RoutineItem[]>(() => {
    const stretch = this.stretch();
    return stretch ? [{ code: stretch.code, goal: null }] : [];
  });
  protected readonly summary = routineSummary;

  open(stretch: Stretch): void {
    this.reset();
    this.stretch.set(stretch);
    this.sheet().open();
  }

  protected contains(routine: Routine, stretch: Stretch): boolean {
    return routine.steps.some((step) => step.stretch.code === stretch.code);
  }

  protected add(routine: Routine): void {
    const stretch = this.stretch();
    if (!stretch || this.busy() || this.contains(routine, stretch)) {
      return;
    }
    this.saving.set(routine.id);
    this.failed.set(false);
    this.api
      .updateRoutine(routine.id, {
        name: routine.name,
        items: [...routineItems(routine), { code: stretch.code, goal: null }],
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(null);
          this.store.routinesSaved();
          this.confirm(routine.id);
        },
        error: () => {
          this.saving.set(null);
          this.failed.set(true);
        },
      });
  }

  protected confirm(routineId: string): void {
    this.creating.set(false);
    this.added.set(routineId);
    timer(ADDED_CONFIRMATION_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.added() === routineId) {
          this.sheet().close();
        }
      });
  }

  protected reset(): void {
    this.stretch.set(null);
    this.creating.set(false);
    this.saving.set(null);
    this.added.set(null);
    this.failed.set(false);
  }
}
