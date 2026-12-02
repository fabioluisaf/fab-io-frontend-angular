import { computed, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { lastLoadedValue } from '../shared/resource-value';
import { Routine, Stretch } from './stretch';
import { StretchingApi } from './stretching-api';

@Injectable({ providedIn: 'root' })
export class StretchingStore {
  private readonly api = inject(StretchingApi);
  private readonly catalogVersion = signal(0);
  private readonly routinesVersion = signal(0);

  private readonly areasResource = rxResource({ stream: () => this.api.areas() });
  private readonly catalogResource = rxResource({
    params: () => this.catalogVersion(),
    stream: () => this.api.catalog(),
  });
  private readonly routinesResource = rxResource({
    params: () => ({ catalog: this.catalogVersion(), routines: this.routinesVersion() }),
    stream: () => this.api.routines(),
  });
  private readonly shownCatalog = lastLoadedValue(this.catalogResource);
  private readonly shownRoutines = lastLoadedValue(this.routinesResource);
  private autoOpenDone = false;

  readonly areas = computed(() =>
    this.areasResource.hasValue() ? this.areasResource.value() : [],
  );
  readonly catalog = computed(() => this.shownCatalog() ?? []);
  readonly catalogLoaded = computed(() => this.shownCatalog() !== undefined);
  readonly catalogFailed = computed(
    () => this.catalogResource.status() === 'error' || this.areasResource.status() === 'error',
  );
  readonly routines = computed(() => this.shownRoutines() ?? []);
  readonly routinesLoaded = computed(() => this.shownRoutines() !== undefined);
  readonly routinesFailed = computed(() => this.routinesResource.status() === 'error');

  routine(id: string): Routine | undefined {
    return this.routines().find((routine) => routine.id === id);
  }

  stretch(code: string): Stretch | undefined {
    return this.catalog().find((stretch) => stretch.code === code);
  }

  claimAutoOpen(): boolean {
    const available = !this.autoOpenDone;
    this.autoOpenDone = true;
    return available;
  }

  catalogSaved(): void {
    this.catalogVersion.update((version) => version + 1);
  }

  routinesSaved(): void {
    this.routinesVersion.update((version) => version + 1);
  }

  reload(): void {
    this.areasResource.reload();
    this.catalogResource.reload();
    this.routinesResource.reload();
  }
}
