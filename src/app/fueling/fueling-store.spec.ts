import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { FuelingApi } from './fueling-api';
import { CHOSEN_CAR_KEY, FuelingStore } from './fueling-store';
import { buildCar, buildFill } from './testing/fueling-builder';

describe('FuelingStore', () => {
  const celta = buildCar();
  const uno = buildCar({ id: 'uno', name: 'Uno' });
  const api = { cars: vi.fn(), fills: vi.fn() };

  beforeEach(() => {
    localStorage.clear();
    api.cars.mockReset().mockReturnValue(of({ cars: [celta, uno], apiVersion: '1.0.0' }));
    api.fills
      .mockReset()
      .mockImplementation((carId: string) => of([buildFill({ id: `${carId}-1` })]));
    TestBed.configureTestingModule({ providers: [{ provide: FuelingApi, useValue: api }] });
  });

  afterEach(() => localStorage.clear());

  async function load() {
    const store = TestBed.inject(FuelingStore);
    const settle = async () => {
      store.fills();
      await TestBed.inject(ApplicationRef).whenStable();
    };
    await settle();
    await settle();
    return { store, settle };
  }

  it('should load the cars and the fills of the first one', async () => {
    const { store } = await load();

    expect(store.carsLoaded()).toBe(true);
    expect(store.cars()).toEqual([celta, uno]);
    expect(store.apiVersion()).toBe('1.0.0');
    expect(store.car()).toEqual(celta);
    expect(store.fillsLoaded()).toBe(true);
    expect(store.fills().map(({ id }) => id)).toEqual(['celta-1']);
  });

  it('should remember the chosen car', async () => {
    const { store, settle } = await load();

    store.chooseCar('uno');
    expect(store.fillsLoaded()).toBe(false);
    await settle();

    expect(store.car()).toEqual(uno);
    expect(store.fills().map(({ id }) => id)).toEqual(['uno-1']);
    expect(localStorage.getItem(CHOSEN_CAR_KEY)).toBe('uno');
  });

  it('should start on the car chosen before, or on the first when it is gone', async () => {
    localStorage.setItem(CHOSEN_CAR_KEY, 'uno');
    const { store, settle } = await load();
    expect(store.car()).toEqual(uno);

    api.cars.mockReturnValue(of({ cars: [celta], apiVersion: '1.0.0' }));
    store.carsSaved();
    await settle();
    await settle();

    expect(store.car()).toEqual(celta);
  });

  it('should keep showing the fills while they load again', async () => {
    const { store, settle } = await load();
    api.fills.mockReturnValue(of([buildFill({ id: 'novo' }), buildFill({ id: 'celta-1' })]));

    store.fillsSaved();
    expect(store.fillsLoaded()).toBe(true);
    await settle();

    expect(store.fills().map(({ id }) => id)).toEqual(['novo', 'celta-1']);
  });

  it('should have no car nor fills before the first car', async () => {
    api.cars.mockReturnValue(of({ cars: [], apiVersion: null }));
    const { store } = await load();

    expect(store.carsLoaded()).toBe(true);
    expect(store.car()).toBeNull();
    expect(store.fills()).toEqual([]);
    expect(api.fills).not.toHaveBeenCalled();
  });

  it('should tell when the cars could not be loaded and try again', async () => {
    api.cars.mockReturnValue(throwError(() => new Error('fora do ar')));
    const { store, settle } = await load();

    expect(store.carsFailed()).toBe(true);
    expect(store.carsLoaded()).toBe(false);

    api.cars.mockReturnValue(of({ cars: [celta], apiVersion: '1.0.0' }));
    store.reload();
    await settle();
    await settle();

    expect(store.carsFailed()).toBe(false);
    expect(store.car()).toEqual(celta);
  });
});
