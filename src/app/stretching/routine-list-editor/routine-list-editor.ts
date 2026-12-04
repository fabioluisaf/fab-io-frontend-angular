import {
  afterNextRender,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  LucideChevronLeft,
  LucideMenu,
  LucidePencil,
  LucideRedo2,
  LucideTrash2,
  LucideUndo2,
} from '@lucide/angular';
import { finalize } from 'rxjs';
import { DragSort } from '../../shared/drag-sort';
import { animateReorder } from '../../shared/reorder-animation';
import { UndoHistory } from '../../shared/undo-history';
import { RoutineProgress } from '../routine-progress';
import { StretchRow } from '../stretch-row/stretch-row';
import { Goal, Routine, routineItems } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';
import { TargetForm } from '../target-form/target-form';
import { ListEntry, listEntries, moveEntry, withGoal } from './list-entries';

@Component({
  selector: 'app-routine-list-editor',
  imports: [
    LucideChevronLeft,
    LucideMenu,
    LucidePencil,
    LucideRedo2,
    LucideTrash2,
    LucideUndo2,
    StretchRow,
    TargetForm,
  ],
  templateUrl: './routine-list-editor.html',
  styleUrl: './routine-list-editor.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'sheet-panel' },
})
export class RoutineListEditor {
  private readonly api = inject(StretchingApi);
  private readonly store = inject(StretchingStore);
  private readonly progress = inject(RoutineProgress);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly sorter = new DragSort(':scope > .row', inject(ElementRef).nativeElement);

  readonly routine = input.required<Routine>();
  readonly finished = output<void>();

  protected readonly history = computed(
    () => new UndoHistory<readonly ListEntry[]>(listEntries(this.routine().steps)),
  );
  protected readonly entries = computed(() => this.history().present());
  protected readonly editing = signal<ListEntry | null>(null);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);

  protected startDrag(event: PointerEvent, entry: ListEntry): void {
    const list = this.list()?.nativeElement;
    if (event.button !== 0 || this.saving() || !list) {
      return;
    }
    event.preventDefault();
    this.sorter.start(event, list, this.entries().indexOf(entry));
  }

  protected moveDrag(event: PointerEvent): void {
    this.sorter.move(event);
  }

  protected endDrag(): void {
    this.sorter.end((from, to) => {
      this.history().push(moveEntry(this.entries(), from, to));
      this.changeDetector.detectChanges();
    });
  }

  protected moveByKey(event: KeyboardEvent, entry: ListEntry): void {
    const direction = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (direction === 0) {
      return;
    }
    event.preventDefault();
    const entries = this.entries();
    const from = entries.indexOf(entry);
    const next = moveEntry(entries, from, from + direction);
    if (next === entries) {
      return;
    }
    animateReorder(
      this.list()?.nativeElement,
      () => this.history().push(next),
      () => this.changeDetector.detectChanges(),
    );
    afterNextRender(() => this.focusHandle(entry.key), { injector: this.injector });
  }

  protected remove(entry: ListEntry): void {
    animateReorder(
      this.list()?.nativeElement,
      () => this.history().push(this.entries().filter(({ key }) => key !== entry.key)),
      () => this.changeDetector.detectChanges(),
    );
  }

  protected applyGoal(entry: ListEntry, goal: Goal | null): void {
    this.history().push(
      this.entries().map((item) =>
        item.key === entry.key ? { ...item, step: withGoal(item.step, goal) } : item,
      ),
    );
    this.editing.set(null);
  }

  protected save(): void {
    const routine = this.routine();
    const history = this.history();
    if (!history.changed()) {
      this.finished.emit();
      return;
    }
    const entries = history.present();
    this.saving.set(true);
    this.failed.set(false);
    this.api
      .updateRoutine(routine.id, {
        name: routine.name,
        items: routineItems({ ...routine, steps: entries.map(({ step }) => step) }),
      })
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.progress.reordered(
            routine.id,
            entries.map(({ origin }) => origin),
          );
          this.store.routinesSaved();
          this.finished.emit();
        },
        error: () => this.failed.set(true),
      });
  }

  private focusHandle(key: number): void {
    this.list()?.nativeElement.querySelector<HTMLElement>(`[data-handle="${key}"]`)?.focus();
  }
}
