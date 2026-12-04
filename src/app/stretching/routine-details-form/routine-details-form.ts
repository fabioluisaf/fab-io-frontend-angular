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
import { LucideImagePlus, LucideTrash2 } from '@lucide/angular';
import { concat, finalize, Observable, toArray } from 'rxjs';
import { squareImage } from '../../shared/square-image';
import { CoverPicker } from '../cover-picker/cover-picker';
import { RoutineCover } from '../routine-cover/routine-cover';
import { Routine, routineItems } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

const NAME_MAX = 100;
const COVER_SIZE = 800;

type CoverDraft =
  | { kind: 'keep' }
  | { kind: 'photo'; photo: Blob; url: string }
  | { kind: 'icon'; code: string }
  | { kind: 'none' };

@Component({
  selector: 'app-routine-details-form',
  imports: [CoverPicker, LucideImagePlus, LucideTrash2, RoutineCover],
  templateUrl: './routine-details-form.html',
  styleUrl: './routine-details-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'sheet-panel' },
})
export class RoutineDetailsForm {
  private readonly api = inject(StretchingApi);
  private readonly store = inject(StretchingStore);
  private readonly destroyRef = inject(DestroyRef);

  readonly routine = input.required<Routine>();
  readonly finished = output<void>();

  protected readonly nameMax = NAME_MAX;
  protected readonly name = linkedSignal(() => this.routine().name);
  protected readonly cover = signal<CoverDraft>({ kind: 'keep' });
  protected readonly preview = computed<Routine>(() => {
    const routine = this.routine();
    const cover = this.cover();
    switch (cover.kind) {
      case 'photo':
        return { ...routine, coverUrl: cover.url };
      case 'icon':
        return { ...routine, coverUrl: null, icon: cover.code };
      case 'none':
        return { ...routine, coverUrl: null, icon: null };
      default:
        return routine;
    }
  });
  protected readonly selectedIcon = computed(() => {
    const preview = this.preview();
    return preview.coverUrl ? null : preview.icon;
  });
  protected readonly removable = computed(() => {
    const preview = this.preview();
    return preview.coverUrl !== null || preview.icon !== null;
  });
  protected readonly submitted = signal(false);
  protected readonly preparing = signal(false);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => this.releasePhoto(this.cover()));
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
      const photo = await squareImage(file, COVER_SIZE);
      this.setCover({ kind: 'photo', photo, url: URL.createObjectURL(photo) });
    } catch {
      this.failed.set(true);
    } finally {
      this.preparing.set(false);
    }
  }

  protected pickIcon(code: string): void {
    this.setCover({ kind: 'icon', code });
  }

  protected removeCover(): void {
    this.setCover({ kind: 'none' });
  }

  protected save(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
    const name = this.name().trim();
    if (!name) {
      return;
    }
    const requests = this.requests(this.routine(), name);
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
          this.store.routinesSaved();
          this.finished.emit();
        },
        error: () => this.failed.set(true),
      });
  }

  private requests(routine: Routine, name: string): Observable<Routine>[] {
    const requests: Observable<Routine>[] = [];
    if (name !== routine.name) {
      requests.push(this.api.updateRoutine(routine.id, { name, items: routineItems(routine) }));
    }
    const cover = this.cover();
    if (cover.kind === 'photo') {
      requests.push(this.api.setCoverPhoto(routine.id, cover.photo));
    } else if (cover.kind === 'icon') {
      requests.push(this.api.setCoverIcon(routine.id, cover.code));
    } else if (cover.kind === 'none' && (routine.coverUrl || routine.icon)) {
      requests.push(this.api.removeCover(routine.id));
    }
    return requests;
  }

  private setCover(next: CoverDraft): void {
    this.releasePhoto(this.cover());
    this.cover.set(next);
  }

  private releasePhoto(cover: CoverDraft): void {
    if (cover.kind === 'photo') {
      URL.revokeObjectURL(cover.url);
    }
  }
}
