import { computed, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { BrowserStorage } from '../core/browser-storage';
import { lastLoadedValue, valueOr } from '../shared/resource-value';
import { Car, Fill } from './fueling';
import { FuelingApi } from './fueling-api';

export const CHOSEN_CAR_KEY = 'abastecimentos-carro';

interface LoadedFills {
  carId: string | null;
  fills: Fill[] | undefined;
}

@Injectable({ providedIn: 'root' })
export class FuelingStore {
  private readonly api = inject(FuelingApi);
  private readonly storage = inject(BrowserStorage);
  private readonly carsVersion = signal(0);
  private readonly fillsVersion = signal(0);
  private readonly chosenCarId = signal(this.storage.get(CHOSEN_CAR_KEY));

  private readonly carsResource = rxResource({
    params: () => this.carsVersion(),
    stream: () => this.api.cars(),
  });
  private readonly shownCars = lastLoadedValue(this.carsResource);

  readonly cars = computed(() => this.shownCars()?.cars ?? []);
  readonly apiVersion = computed(() => this.shownCars()?.apiVersion ?? null);
  readonly carsLoaded = computed(() => this.shownCars() !== undefined);
  readonly carsFailed = computed(() => this.carsResource.status() === 'error');
  readonly car = computed<Car | null>(
    () => this.cars().find((car) => car.id === this.chosenCarId()) ?? this.cars()[0] ?? null,
  );

  private readonly fillsResource = rxResource({
    params: () => {
      const car = this.car();
      return car
        ? { carId: car.id, cars: this.carsVersion(), fills: this.fillsVersion() }
        : undefined;
    },
    stream: ({ params }) => this.api.fills(params.carId),
  });
  private readonly shownFills = linkedSignal<LoadedFills, Fill[] | undefined>({
    source: () => ({
      carId: this.car()?.id ?? null,
      fills: valueOr(this.fillsResource, undefined),
    }),
    computation: (source, previous) =>
      source.fills ?? (previous?.source.carId === source.carId ? previous.value : undefined),
  });

  readonly fills = computed(() => this.shownFills() ?? []);
  readonly fillsLoaded = computed(() => this.shownFills() !== undefined);
  readonly fillsFailed = computed(() => this.fillsResource.status() === 'error');

  chooseCar(id: string): void {
    this.chosenCarId.set(id);
    this.storage.set(CHOSEN_CAR_KEY, id);
  }

  carsSaved(): void {
    this.carsVersion.update((version) => version + 1);
  }

  fillsSaved(): void {
    this.fillsVersion.update((version) => version + 1);
  }

  reload(): void {
    this.carsResource.reload();
    this.fillsResource.reload();
  }
}
