import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucideChevronRight, LucidePlus } from '@lucide/angular';
import { formSubmission } from '../../shared/form-submission';
import { durationLabel, Routine } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

const NAME_MAX = 100;

@Component({
  selector: 'app-routines-page',
  imports: [RouterLink, LucideChevronRight, LucidePlus],
  templateUrl: './routines-page.html',
  styleUrl: './routines-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoutinesPage {
  private readonly api = inject(StretchingApi);
  private readonly router = inject(Router);
  protected readonly store = inject(StretchingStore);

  protected readonly submission = formSubmission();
  protected readonly nameMax = NAME_MAX;
  protected readonly creating = signal(false);
  protected readonly name = signal('');
  protected readonly nameError = computed(() =>
    this.submission.submitted() && !this.name().trim() ? 'Informe o nome da rotina.' : null,
  );

  constructor() {
    effect(() => {
      if (!this.store.routinesLoaded()) {
        return;
      }
      const routines = this.store.routines();
      untracked(() => {
        if (this.store.claimAutoOpen() && routines.length === 1) {
          void this.router.navigate(['/alongamentos/rotinas', routines[0].id], {
            replaceUrl: true,
          });
        }
      });
    });
  }

  protected summary(routine: Routine): string {
    const count = routine.steps.length;
    const stretches = `${count} ${count === 1 ? 'alongamento' : 'alongamentos'}`;
    return routine.seconds > 0 ? `${stretches} · ${durationLabel(routine.seconds)}` : stretches;
  }

  protected create(event: Event): void {
    this.submission.start(event);
    const name = this.name().trim();
    if (!name) {
      this.submission.focusFirstError();
      return;
    }
    this.submission.send(this.api.createRoutine({ name, items: [] }), (routine) => {
      this.store.routinesSaved();
      void this.router.navigate(['/alongamentos/rotinas', routine.id]);
    });
  }
}
