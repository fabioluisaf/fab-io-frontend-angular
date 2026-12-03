import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucideChevronRight } from '@lucide/angular';
import { formSubmission } from '../../shared/form-submission';
import { durationLabel, Routine } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

const NAME_MAX = 100;

@Component({
  selector: 'app-routines-page',
  imports: [RouterLink, LucideChevronRight],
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
  readonly nova = input<string>();

  protected readonly creating = linkedSignal(() => this.nova() !== undefined);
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
        if (!this.creating() && this.store.claimAutoOpen() && routines.length === 1) {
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

  protected cancel(): void {
    this.name.set('');
    this.creating.set(false);
    void this.router.navigate(['/alongamentos/rotinas'], { replaceUrl: true });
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
