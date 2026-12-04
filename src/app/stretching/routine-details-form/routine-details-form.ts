import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { LucideImagePlus, LucideTrash2 } from '@lucide/angular';
import { concat, Observable, toArray } from 'rxjs';
import { formSubmission } from '../../shared/form-submission';
import { textValue } from '../../shared/input-value';
import { photoChoice } from '../../shared/photo-choice';
import { squareImage } from '../../shared/square-image';
import { CoverPicker } from '../cover-picker/cover-picker';
import { RoutineCover } from '../routine-cover/routine-cover';
import { NAME_MAX, Routine, routineItems } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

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

  readonly routine = input.required<Routine>();
  readonly finished = output<void>();

  protected readonly textValue = textValue;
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
  protected readonly submission = formSubmission({ releaseOnSuccess: true });
  private readonly photos = photoChoice((file) => squareImage(file, COVER_SIZE));
  protected readonly preparing = this.photos.preparing;

  protected async pickPhoto(event: Event): Promise<void> {
    try {
      const chosen = await this.photos.choose(event);
      if (chosen) {
        this.cover.set({ kind: 'photo', ...chosen });
      }
    } catch {
      this.submission.fail();
    }
  }

  protected pickIcon(code: string): void {
    this.setCover({ kind: 'icon', code });
  }

  protected removeCover(): void {
    this.setCover({ kind: 'none' });
  }

  protected save(event: Event): void {
    this.submission.start(event);
    const name = this.name().trim();
    if (!name) {
      return;
    }
    const requests = this.requests(this.routine(), name);
    if (requests.length === 0) {
      this.finished.emit();
      return;
    }
    this.submission.send(concat(...requests).pipe(toArray()), () => {
      this.store.routinesSaved();
      this.finished.emit();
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
    this.photos.release();
    this.cover.set(next);
  }
}
