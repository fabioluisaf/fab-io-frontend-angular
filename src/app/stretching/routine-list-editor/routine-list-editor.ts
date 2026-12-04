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
import { animateReorder } from '../../shared/reorder-animation';
import { UndoHistory } from '../../shared/undo-history';
import { RoutineProgress } from '../routine-progress';
import { StretchRow } from '../stretch-row/stretch-row';
import { Goal, Routine, routineItems } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';
import { TargetForm } from '../target-form/target-form';
import { ListEntry, listEntries, moveEntry, withGoal } from './list-entries';

const DROP_DURATION_MS = 180;
const EDGE_SCROLL_ZONE = 48;
const EDGE_SCROLL_STEP = 12;

interface Slot {
  top: number;
  height: number;
}

interface Drag {
  rows: HTMLElement[];
  slots: Slot[];
  from: number;
  to: number;
  grabOffset: number;
}

function scrollParent(element: HTMLElement): HTMLElement | null {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return parent;
    }
  }
  return null;
}

function shiftFor(index: number, from: number, to: number, height: number): number {
  if (from < to && index > from && index <= to) {
    return -height;
  }
  if (to < from && index >= to && index < from) {
    return height;
  }
  return 0;
}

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
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private drag: Drag | null = null;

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
    const rows = [...list.querySelectorAll<HTMLElement>(':scope > .row')];
    const from = this.entries().indexOf(entry);
    const row = rows[from];
    if (!row) {
      return;
    }
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    const slots = rows.map(({ offsetTop, offsetHeight }) => ({
      top: offsetTop,
      height: offsetHeight,
    }));
    this.drag = {
      rows,
      slots,
      from,
      to: from,
      grabOffset: event.clientY - list.getBoundingClientRect().top - slots[from].top,
    };
    list.classList.add('sorting');
    row.classList.add('dragging');
  }

  protected moveDrag(event: PointerEvent): void {
    const drag = this.drag;
    const list = this.list()?.nativeElement;
    if (!drag || !list) {
      return;
    }
    this.scrollNearEdges(event.clientY);
    const { rows, slots, from } = drag;
    const dragged = slots[from];
    const top = event.clientY - list.getBoundingClientRect().top - drag.grabOffset;
    const center = top + dragged.height / 2;
    drag.to = slots.filter(
      (slot, index) => index !== from && slot.top + slot.height / 2 < center,
    ).length;
    rows[from].style.translate = `0 ${top - dragged.top}px`;
    rows.forEach((row, index) => {
      if (index !== from) {
        const shift = shiftFor(index, from, drag.to, dragged.height);
        row.style.translate = shift === 0 ? '' : `0 ${shift}px`;
      }
    });
  }

  protected endDrag(): void {
    const drag = this.drag;
    const list = this.list()?.nativeElement;
    this.drag = null;
    if (!drag || !list) {
      return;
    }
    const row = drag.rows[drag.from];
    const before = row.getBoundingClientRect().top;
    list.classList.remove('sorting');
    row.classList.remove('dragging');
    drag.rows.forEach((item) => (item.style.translate = ''));
    const entries = this.entries();
    this.history().push(moveEntry(entries, drag.from, drag.to));
    this.changeDetector.detectChanges();
    const delta = before - row.getBoundingClientRect().top;
    if (Math.abs(delta) >= 1) {
      row.animate?.([{ translate: `0 ${delta}px` }, { translate: '0 0' }], {
        duration: DROP_DURATION_MS,
        easing: 'ease-out',
      });
    }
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

  private scrollNearEdges(pointerY: number): void {
    const body = scrollParent(this.host);
    if (!body) {
      return;
    }
    const { top, bottom } = body.getBoundingClientRect();
    if (pointerY < top + EDGE_SCROLL_ZONE) {
      body.scrollTop -= EDGE_SCROLL_STEP;
    } else if (pointerY > bottom - EDGE_SCROLL_ZONE) {
      body.scrollTop += EDGE_SCROLL_STEP;
    }
  }

  private focusHandle(key: number): void {
    this.list()?.nativeElement.querySelector<HTMLElement>(`[data-handle="${key}"]`)?.focus();
  }
}
