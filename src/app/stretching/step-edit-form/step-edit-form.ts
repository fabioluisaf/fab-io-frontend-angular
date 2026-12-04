import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LucideImagePlus, LucidePersonStanding, LucideRotateCcw } from '@lucide/angular';
import { concat, finalize, Observable, toArray } from 'rxjs';
import { croppedImage } from '../../shared/square-image';
import { GoalFields } from '../goal-fields/goal-fields';
import {
  Goal,
  Measure,
  Routine,
  routineGoal,
  routineHint,
  routineItems,
  Sides,
  targetFor,
} from '../stretch';
import { stretchImageUrl, StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

const NAME_MAX = 100;
const DESCRIPTION_MAX = 1000;
const PHOTO_WIDTH = 1200;
const PHOTO_RATIO = 4 / 3;

type PhotoDraft =
  { kind: 'keep' } | { kind: 'photo'; photo: Blob; url: string } | { kind: 'original' };

@Component({
  selector: 'app-step-edit-form',
  imports: [GoalFields, LucideImagePlus, LucidePersonStanding, LucideRotateCcw],
  templateUrl: './step-edit-form.html',
  styleUrl: './step-edit-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'sheet-panel' },
})
export class StepEditForm {
  private readonly api = inject(StretchingApi);
  private readonly store = inject(StretchingStore);
  private readonly destroyRef = inject(DestroyRef);

  readonly routine = input.required<Routine>();
  readonly index = input.required<number>();
  readonly finished = output<void>();

  protected readonly nameMax = NAME_MAX;
  protected readonly descriptionMax = DESCRIPTION_MAX;
  protected readonly step = computed(() => this.routine().steps[this.index()]);
  protected readonly name = linkedSignal(() => this.step().stretch.name);
  protected readonly description = linkedSignal(() => this.step().stretch.description);
  protected readonly measure = linkedSignal<Measure>(() => this.step().measure);
  protected readonly sides = linkedSignal<Sides>(() => this.step().sides);
  protected readonly target = linkedSignal(() => {
    const step = this.step();
    return targetFor(this.measure(), [step, step.stretch]);
  });
  protected readonly hint = computed(() => routineHint(this.step()));
  protected readonly photo = signal<PhotoDraft>({ kind: 'keep' });
  protected readonly photoUrl = computed(() => {
    const photo = this.photo();
    const { stretch } = this.step();
    if (photo.kind === 'photo') {
      return photo.url;
    }
    return photo.kind === 'original' ? stretchImageUrl(stretch.code) : stretch.imageUrl;
  });
  protected readonly photoFailed = linkedSignal({
    source: this.photoUrl,
    computation: () => false,
  });
  protected readonly restorable = computed(() => {
    const photo = this.photo();
    return photo.kind === 'photo' || (photo.kind === 'keep' && this.step().stretch.customPhoto);
  });
  protected readonly errors = computed(() => ({
    name: this.name().trim() ? null : 'Informe o nome.',
    description: this.description().trim() ? null : 'Informe a descrição.',
  }));
  protected readonly submitted = signal(false);
  protected readonly preparing = signal(false);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => this.releasePhoto(this.photo()));
  }

  protected async pickPhoto(event: Event): Promise<void> {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (!file) {
      return;
    }
    this.preparing.set(true);
    try {
      const photo = await croppedImage(file, PHOTO_WIDTH, PHOTO_RATIO);
      this.setPhoto({ kind: 'photo', photo, url: URL.createObjectURL(photo) });
    } catch {
      this.failed.set(true);
    } finally {
      this.preparing.set(false);
    }
  }

  protected restorePhoto(): void {
    this.setPhoto(this.step().stretch.customPhoto ? { kind: 'original' } : { kind: 'keep' });
  }

  protected save(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
    const errors = this.errors();
    if (errors.name || errors.description) {
      return;
    }
    const catalogRequests = this.catalogRequests();
    const routineRequest = this.routineRequest();
    const requests = routineRequest ? [...catalogRequests, routineRequest] : catalogRequests;
    if (requests.length === 0) {
      this.finished.emit();
      return;
    }
    this.saving.set(true);
    this.failed.set(false);
    concat(...requests)
      .pipe(
        toArray(),
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          if (catalogRequests.length > 0) {
            this.store.catalogSaved();
          } else {
            this.store.routinesSaved();
          }
          this.finished.emit();
        },
        error: () => this.failed.set(true),
      });
  }

  private catalogRequests(): Observable<unknown>[] {
    const { stretch } = this.step();
    const name = this.name().trim();
    const description = this.description().trim();
    const requests: Observable<unknown>[] = [];
    if (name !== stretch.name || description !== stretch.description) {
      requests.push(this.api.customize(stretch.code, { ...stretch, name, description }));
    }
    const photo = this.photo();
    if (photo.kind === 'photo') {
      requests.push(this.api.setStretchPhoto(stretch.code, photo.photo));
    } else if (photo.kind === 'original' && stretch.customPhoto) {
      requests.push(this.api.removeStretchPhoto(stretch.code));
    }
    return requests;
  }

  private routineRequest(): Observable<unknown> | null {
    const routine = this.routine();
    const step = this.step();
    const goal: Goal = { measure: this.measure(), sides: this.sides(), target: this.target() };
    const unchanged =
      goal.measure === step.measure && goal.sides === step.sides && goal.target === step.target;
    if (unchanged) {
      return null;
    }
    const items = routineItems(routine);
    items[this.index()] = { ...items[this.index()], goal: routineGoal(step.stretch, goal) };
    return this.api.updateRoutine(routine.id, { name: routine.name, items });
  }

  private setPhoto(next: PhotoDraft): void {
    this.releasePhoto(this.photo());
    this.photo.set(next);
  }

  private releasePhoto(photo: PhotoDraft): void {
    if (photo.kind === 'photo') {
      URL.revokeObjectURL(photo.url);
    }
  }
}
