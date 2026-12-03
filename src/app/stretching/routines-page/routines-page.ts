import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucideChevronRight, LucidePlus } from '@lucide/angular';
import { NewRoutineForm } from '../new-routine-form/new-routine-form';
import { Routine, routineSummary } from '../stretch';
import { StretchingStore } from '../stretching-store';

@Component({
  selector: 'app-routines-page',
  imports: [RouterLink, LucideChevronRight, LucidePlus, NewRoutineForm],
  templateUrl: './routines-page.html',
  styleUrl: './routines-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoutinesPage {
  private readonly router = inject(Router);
  protected readonly store = inject(StretchingStore);

  protected readonly creating = signal(false);
  protected readonly summary = routineSummary;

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

  protected open(routine: Routine): void {
    void this.router.navigate(['/alongamentos/rotinas', routine.id]);
  }
}
