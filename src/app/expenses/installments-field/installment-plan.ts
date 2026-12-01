import { computed, Signal, signal, WritableSignal } from '@angular/core';
import { isEvenSplit, splitEvenly } from './installment-split';

const MAX_INSTALLMENTS = 1000;

export interface InstallmentPlan {
  readonly count: Signal<number>;
  readonly parcelCents: Signal<number[]>;
  readonly adjusted: Signal<boolean>;
  readonly installmentAmount: Signal<number>;
  readonly customAmounts: Signal<number[] | null>;
  load(count: number, parcelCents: number[] | null): void;
  changeCount(step: number): void;
  changeTotal(cents: number): void;
  changeParcel(index: number, cents: number): void;
  splitEvenly(): void;
}

export function installmentPlan(
  totalCents: WritableSignal<number>,
  available: Signal<boolean>,
): InstallmentPlan {
  const chosenCount = signal(1);
  const customCents = signal<number[] | null>(null);
  const count = computed(() => (available() ? chosenCount() : 1));
  const adjusted = computed(() => customCents()?.length === count());
  const parcelCents = computed(() => {
    const custom = customCents();
    return custom?.length === count() ? custom : splitEvenly(totalCents(), count());
  });

  return {
    count,
    parcelCents,
    adjusted,
    installmentAmount: computed(() => totalCents() / 100 / count()),
    customAmounts: computed(() => (adjusted() ? parcelCents().map((cents) => cents / 100) : null)),
    load: (newCount, parcels) => {
      chosenCount.set(newCount);
      customCents.set(parcels && parcels.length > 1 && !isEvenSplit(parcels) ? parcels : null);
    },
    changeCount: (step) => {
      chosenCount.update((current) => Math.min(MAX_INSTALLMENTS, Math.max(1, current + step)));
      customCents.set(null);
    },
    changeTotal: (cents) => {
      totalCents.set(cents);
      customCents.set(null);
    },
    changeParcel: (index, cents) => {
      const parcels = [...parcelCents()];
      parcels[index] = cents;
      customCents.set(parcels);
      totalCents.set(parcels.reduce((sum, value) => sum + value, 0));
    },
    splitEvenly: () => customCents.set(null),
  };
}
