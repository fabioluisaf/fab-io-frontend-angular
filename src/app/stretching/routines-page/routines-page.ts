import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucidePencil, LucidePlus, LucideTrash2 } from '@lucide/angular';
import { tap } from 'rxjs';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { NewRoutineForm } from '../new-routine-form/new-routine-form';
import { RoutineCover } from '../routine-cover/routine-cover';
import { RoutineRename } from '../routine-rename/routine-rename';
import { Routine, routineSummary } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

@Component({
  selector: 'app-routines-page',
  imports: [
    RouterLink,
    LucidePencil,
    LucidePlus,
    LucideTrash2,
    ConfirmDialog,
    NewRoutineForm,
    RoutineCover,
    RoutineRename,
  ],
  templateUrl: './routines-page.html',
  styleUrl: './routines-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoutinesPage {
  private readonly router = inject(Router);
  private readonly api = inject(StretchingApi);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  protected readonly store = inject(StretchingStore);

  protected readonly creating = signal(false);
  protected readonly editing = signal(false);
  protected readonly renamingId = signal<string | null>(null);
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
        if (routines.length === 0) {
          this.editing.set(false);
        }
      });
    });
  }

  protected open(routine: Routine): void {
    void this.router.navigate(['/alongamentos/rotinas', routine.id]);
  }

  protected toggleEditing(): void {
    this.editing.update((editing) => !editing);
    this.creating.set(false);
    this.cancelRename();
  }

  protected startRename(routine: Routine): void {
    this.renamingId.set(routine.id);
  }

  protected cancelRename(): void {
    this.renamingId.set(null);
  }

  protected confirmDelete(routine: Routine): void {
    this.cancelRename();
    this.confirmDialog().open({
      title: 'Excluir rotina?',
      message: `"${routine.name}" será excluída. Os alongamentos continuam no catálogo.`,
      confirmLabel: 'Excluir',
      runningLabel: 'Excluindo…',
      errorMessage: 'Não foi possível excluir a rotina. Tente novamente.',
      run: () => this.api.deleteRoutine(routine.id).pipe(tap(() => this.store.routinesSaved())),
    });
  }
}
