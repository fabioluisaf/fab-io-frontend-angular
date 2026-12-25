import { Car, Fill } from '../fueling';

export function buildCar(changes: Partial<Car> = {}): Car {
  return { id: 'celta', name: 'Celta', tankLiters: 54, initialEthanolShare: 0.4819, ...changes };
}

export function buildFill(changes: Partial<Fill> = {}): Fill {
  return {
    id: 'a1',
    date: '2026-12-07',
    odometer: 222186,
    gasolinePrice: 6.25,
    gasolineLiters: 24.391,
    ethanolPrice: 4.14,
    ethanolLiters: 10,
    liters: 34.391,
    totalPaid: 193.84,
    costPerLiter: 5.64,
    distance: 331,
    days: 12,
    kmPerLiter: 9.625,
    litersPerKm: 0.1039,
    costPerKm: 0.59,
    tankEthanolLiters: 28.138,
    tankEthanolShare: 0.5211,
    ethanolBreakdown: {
      tankLiters: 54,
      previousShare: 0.5269,
      leftoverLiters: 19.609,
      leftoverEthanol: 10.333,
      addedEthanol: 10,
      gasolineBlend: 0.32,
      gasolineEthanol: 7.805,
    },
    ...changes,
  };
}
