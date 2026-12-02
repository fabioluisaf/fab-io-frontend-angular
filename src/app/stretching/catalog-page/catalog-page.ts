import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideCheck, LucidePencil, LucidePlus, LucideSearch } from '@lucide/angular';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { matchesText } from '../../shared/text-search';
import { StretchCard } from '../stretch-card/stretch-card';
import { StretchForm } from '../stretch-form/stretch-form';
import { routineItems, Stretch } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';

@Component({
  selector: 'app-catalog-page',
  imports: [
    BottomSheet,
    LucideCheck,
    LucidePencil,
    LucidePlus,
    LucideSearch,
    RouterLink,
    StretchCard,
    StretchForm,
  ],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogPage {
  private readonly api = inject(StretchingApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sheet = viewChild.required(BottomSheet);
  protected readonly store = inject(StretchingStore);

  readonly rotina = input<string>();

  protected readonly search = signal('');
  protected readonly area = signal<string | null>(null);
  protected readonly editing = signal<Stretch | null>(null);
  protected readonly adding = signal<string | null>(null);
  protected readonly addFailed = signal(false);

  protected readonly targetRoutine = computed(() => {
    const id = this.rotina();
    return id ? this.store.routine(id) : undefined;
  });
  protected readonly inRoutine = computed(
    () => new Set(this.targetRoutine()?.steps.map((step) => step.stretch.code) ?? []),
  );
  protected readonly sections = computed(() => {
    const query = this.search();
    const selected = this.area();
    const stretches = this.store
      .catalog()
      .filter(
        (stretch) =>
          (selected === null || stretch.area === selected) &&
          matchesText(`${stretch.name} ${stretch.description}`, query),
      );
    return this.store
      .areas()
      .map((area) => ({ area, stretches: stretches.filter((item) => item.area === area.code) }))
      .filter((section) => section.stretches.length > 0);
  });

  protected selectArea(code: string | null): void {
    this.area.update((current) => (current === code ? null : code));
  }

  protected edit(stretch: Stretch): void {
    this.editing.set(stretch);
    this.sheet().open();
  }

  protected onSaved(): void {
    this.store.catalogSaved();
    this.sheet().close();
  }

  protected add(stretch: Stretch): void {
    const routine = this.targetRoutine();
    if (!routine || this.adding()) {
      return;
    }
    this.adding.set(stretch.code);
    this.addFailed.set(false);
    this.api
      .updateRoutine(routine.id, {
        name: routine.name,
        items: [...routineItems(routine), { code: stretch.code, target: null }],
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.adding.set(null);
          this.store.routinesSaved();
        },
        error: () => {
          this.adding.set(null);
          this.addFailed.set(true);
        },
      });
  }
}
