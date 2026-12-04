import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LucideCheck, LucidePlus } from '@lucide/angular';
import { finalize } from 'rxjs';
import { CatalogFilters } from '../catalog-filters/catalog-filters';
import { catalogSections } from '../catalog-filters/catalog-sections';
import { StretchRow } from '../stretch-row/stretch-row';
import { Routine, routineItems, Stretch } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

@Component({
  selector: 'app-catalog-picker',
  imports: [CatalogFilters, LucideCheck, LucidePlus, StretchRow],
  templateUrl: './catalog-picker.html',
  styleUrl: './catalog-picker.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'sheet-panel' },
})
export class CatalogPicker {
  private readonly api = inject(StretchingApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly store = inject(StretchingStore);

  readonly routine = input.required<Routine>();
  readonly finished = output<void>();

  protected readonly search = signal('');
  protected readonly area = signal<string | null>(null);
  protected readonly adding = signal<string | null>(null);
  protected readonly failed = signal(false);
  protected readonly sections = computed(() =>
    catalogSections(this.store.catalog(), this.store.areas(), this.search(), this.area()),
  );
  protected readonly inRoutine = computed(
    () => new Set(this.routine().steps.map(({ stretch }) => stretch.code)),
  );

  protected add(stretch: Stretch): void {
    const routine = this.routine();
    if (this.adding() || this.inRoutine().has(stretch.code)) {
      return;
    }
    this.adding.set(stretch.code);
    this.failed.set(false);
    this.api
      .updateRoutine(routine.id, {
        name: routine.name,
        items: [...routineItems(routine), { code: stretch.code, goal: null }],
      })
      .pipe(
        finalize(() => this.adding.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.store.routinesSaved(),
        error: () => this.failed.set(true),
      });
  }
}
