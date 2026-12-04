import {
  afterNextRender,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { StepEditForm } from '../step-edit-form/step-edit-form';
import { StopwatchPlayer } from '../stopwatch/stopwatch-player';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  LucideChevronLeft,
  LucideListOrdered,
  LucideListRestart,
  LucidePencil,
  LucidePlus,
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
import { averageColor } from '../../shared/average-color';
import { animateReorder } from '../../shared/reorder-animation';
import { RoutineProgress } from '../routine-progress';
import { RoutineCover } from '../routine-cover/routine-cover';
import { CatalogPicker } from '../catalog-picker/catalog-picker';
import { RoutineDetailsForm } from '../routine-details-form/routine-details-form';
import { RoutineListEditor } from '../routine-list-editor/routine-list-editor';
import { StretchCard } from '../stretch-card/stretch-card';
import { StretchRow } from '../stretch-row/stretch-row';
import { durationLabel, Goal, Routine, RoutineItem, routineItems, RoutineStep } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';
import { TargetForm } from '../target-form/target-form';

interface RoutineEntry {
  step: RoutineStep;
  index: number;
  done: boolean;
}

type Panel = 'details' | 'list' | 'add';

const PANEL_LABELS: Readonly<Record<Panel, string>> = {
  details: 'Nome e foto da rotina',
  list: 'Editar lista da rotina',
  add: 'Adicionar à rotina',
};

const START_ACTIONS: StartActions = [EDIT_ACTION];

@Component({
  selector: 'app-routine-page',
  imports: [
    ActionSwipe,
    BottomSheet,
    CatalogPicker,
    ConfirmDialog,
    LucideChevronLeft,
    LucideListOrdered,
    LucideListRestart,
    LucidePencil,
    LucidePlus,
    LucideX,
    RouterLink,
    RoutineCover,
    StepEditForm,
    StopwatchPlayer,
    RoutineDetailsForm,
    RoutineListEditor,
    StretchCard,
    StretchRow,
    TargetForm,
  ],
  templateUrl: './routine-page.html',
  styleUrl: './routine-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--tint]': 'tint()' },
})
export class RoutinePage {
  private readonly api = inject(StretchingApi);
  private readonly progress = inject(RoutineProgress);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly destroyRef = inject(DestroyRef);
  private readonly sheet = viewChild.required<BottomSheet>('targetSheet');
  private readonly detailsSheet = viewChild.required<BottomSheet>('detailsSheet');
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly panelSheet = viewChild.required<BottomSheet>('panelSheet');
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
  protected readonly stuck = signal(false);
  private readonly toolbar = viewChild<ElementRef<HTMLElement>>('toolbar');
  private readonly coverBox = viewChild<ElementRef<HTMLElement>>('coverBox');
  private readonly coverColor = resource({
    params: () => this.routine()?.coverUrl ?? undefined,
    loader: ({ params }) => averageColor(params),
  });
  protected readonly tint = computed(() => this.coverColor.value() ?? 'var(--color-primary)');
  private readonly detailsIndex = signal<number | null>(null);
  protected readonly details = computed(() => {
    const index = this.detailsIndex();
    return index === null ? null : (this.entries().find((entry) => entry.index === index) ?? null);
  });
  protected readonly editingDetails = signal(false);
  protected readonly panel = signal<Panel | null>(null);
  protected readonly panelLabel = computed(() => {
    const panel = this.panel();
    return panel ? PANEL_LABELS[panel] : 'Rotina';
  });
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = this.coverBox()?.nativeElement.offsetHeight ?? 0;
      const progress = height > 0 ? Math.min(1, Math.max(0, window.scrollY / height)) : 0;
      host.style.setProperty('--cover-progress', progress.toFixed(3));
      const toolbar = this.toolbar()?.nativeElement;
      this.stuck.set(
        !!toolbar &&
          window.scrollY > 0 &&
          toolbar.getBoundingClientRect().top <= parseFloat(getComputedStyle(toolbar).top) + 1,
      );
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    afterNextRender(() => {
      window.addEventListener('scroll', onScroll, { passive: true });
      update();
    });
    this.destroyRef.onDestroy(() => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    });
  }

  protected request(action: ActionId, { step, index }: RoutineEntry): void {
    if (action === 'edit') {
      this.editTarget(step, index);
    } else {
      this.animate(() => this.progress.toggle(this.id(), index));
    }
  }

  protected openPanel(panel: Panel): void {
    this.panel.set(panel);
    this.panelSheet().open();
  }

  protected openDetails(entry: RoutineEntry): void {
    this.detailsIndex.set(entry.index);
    this.editingDetails.set(false);
    this.detailsSheet().open();
  }

  protected closeDetails(): void {
    this.detailsIndex.set(null);
    this.editingDetails.set(false);
  }

  protected removeFromDetails({ step, index }: RoutineEntry): void {
    this.detailsSheet().close();
    this.confirmRemove(step, index);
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

  private animate(change: () => void): void {
    animateReorder(this.list()?.nativeElement, change, () => this.changeDetector.detectChanges());
  }

  private save(routine: Routine, items: RoutineItem[]): Observable<Routine> {
    return this.api
      .updateRoutine(routine.id, { name: routine.name, items })
      .pipe(tap(() => this.store.routinesSaved()));
  }
}
