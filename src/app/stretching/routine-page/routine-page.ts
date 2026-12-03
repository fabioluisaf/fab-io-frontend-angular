import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  LucideChevronLeft,
  LucideListPlus,
  LucideListRestart,
  LucidePencil,
  LucideX,
} from '@lucide/angular';
import { Observable, tap } from 'rxjs';
import { ActionSwipe } from '../../shared/action-swipe/action-swipe';
import {
  ActionId,
  DONE_ACTION,
  EDIT_ACTION,
  StartActions,
  UNDO_ACTION,
} from '../../shared/actions-menu/item-action';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { animateReorder } from '../../shared/reorder-animation';
import { RoutineProgress } from '../routine-progress';
import { StretchCard } from '../stretch-card/stretch-card';
import { durationLabel, Goal, Routine, RoutineItem, routineItems, RoutineStep } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';
import { TargetForm } from '../target-form/target-form';

interface RoutineEntry {
  step: RoutineStep;
  index: number;
  done: boolean;
}

const START_ACTIONS: StartActions = [EDIT_ACTION];

@Component({
  selector: 'app-routine-page',
  imports: [
    ActionSwipe,
    BottomSheet,
    ConfirmDialog,
    LucideChevronLeft,
    LucideListPlus,
    LucideListRestart,
    LucidePencil,
    LucideX,
    RouterLink,
    StretchCard,
    TargetForm,
  ],
  templateUrl: './routine-page.html',
  styleUrl: './routine-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoutinePage {
  private readonly api = inject(StretchingApi);
  private readonly progress = inject(RoutineProgress);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sheet = viewChild.required(BottomSheet);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  protected readonly store = inject(StretchingStore);

  readonly id = input.required<string>();

  protected readonly routine = computed(() => this.store.routine(this.id()));
  protected readonly areaNames = computed(
    () => new Map(this.store.areas().map((area) => [area.code, area.name])),
  );
  protected readonly duration = computed(() => {
    const seconds = this.routine()?.seconds ?? 0;
    return seconds > 0 ? `cerca de ${durationLabel(seconds)}` : null;
  });
  protected readonly entries = computed<RoutineEntry[]>(() => {
    const steps = this.routine()?.steps ?? [];
    const done = this.progress.done(this.id()).filter((index) => index < steps.length);
    const pending = steps
      .map((step, index) => ({ step, index, done: false }))
      .filter(({ index }) => !done.includes(index));
    return [...pending, ...done.map((index) => ({ step: steps[index], index, done: true }))];
  });
  protected readonly doneCount = computed(() => this.entries().filter(({ done }) => done).length);
  protected readonly startActions = START_ACTIONS;
  protected readonly doneAction = DONE_ACTION;
  protected readonly undoAction = UNDO_ACTION;
  protected readonly editing = signal<{ step: RoutineStep; index: number } | null>(null);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);

  protected request(action: ActionId, { step, index }: RoutineEntry): void {
    if (action === 'edit') {
      this.editTarget(step, index);
    } else {
      this.animate(() => this.progress.toggle(this.id(), index));
    }
  }

  protected clearDone(): void {
    this.animate(() => this.progress.clear(this.id()));
  }

  protected editTarget(step: RoutineStep, index: number): void {
    this.editing.set({ step, index });
    this.failed.set(false);
    this.sheet().open();
  }

  protected saveTarget(goal: Goal | null): void {
    const routine = this.routine();
    const editing = this.editing();
    if (!routine || !editing) {
      return;
    }
    const items = routineItems(routine);
    items[editing.index] = { ...items[editing.index], goal };
    this.saving.set(true);
    this.failed.set(false);
    this.save(routine, items)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.sheet().close();
        },
        error: () => {
          this.saving.set(false);
          this.failed.set(true);
        },
      });
  }

  protected confirmRemove(step: RoutineStep, index: number): void {
    const routine = this.routine();
    if (!routine) {
      return;
    }
    this.confirmDialog().open({
      title: 'Tirar da rotina?',
      message: `"${step.stretch.name}" sai de "${routine.name}". Ele continua no catálogo.`,
      confirmLabel: 'Tirar',
      runningLabel: 'Tirando…',
      errorMessage: 'Não foi possível tirar o alongamento. Tente novamente.',
      run: () =>
        this.save(
          routine,
          routineItems(routine).filter((_, position) => position !== index),
        ).pipe(tap(() => this.progress.removed(routine.id, index))),
    });
  }

  protected confirmDelete(): void {
    const routine = this.routine();
    if (!routine) {
      return;
    }
    this.confirmDialog().open({
      title: 'Excluir rotina?',
      message: `"${routine.name}" será excluída. Os alongamentos continuam no catálogo.`,
      confirmLabel: 'Excluir',
      runningLabel: 'Excluindo…',
      errorMessage: 'Não foi possível excluir a rotina. Tente novamente.',
      run: () =>
        this.api.deleteRoutine(routine.id).pipe(
          tap(() => {
            this.store.routinesSaved();
            void this.router.navigate(['/alongamentos/rotinas'], { replaceUrl: true });
          }),
        ),
    });
  }

  private animate(change: () => void): void {
    animateReorder(this.list()?.nativeElement, change, () => this.changeDetector.detectChanges());
  }

  private save(routine: Routine, items: RoutineItem[]): Observable<Routine> {
    return this.api
      .updateRoutine(routine.id, { name: routine.name, items })
      .pipe(tap(() => this.store.routinesSaved()));
  }
}
