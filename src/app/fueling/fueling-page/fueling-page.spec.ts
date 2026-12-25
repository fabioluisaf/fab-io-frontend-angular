import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { FillEditor } from '../fill-editor';
import { Car, Fill } from '../fueling';
import { FuelingApi } from '../fueling-api';
import { FuelingStore } from '../fueling-store';
import { buildCar, buildFill } from '../testing/fueling-builder';
import { FuelingPage } from './fueling-page';

describe('FuelingPage', () => {
  let restoreDialogs: () => void;
  const celta = buildCar();
  const uno = buildCar({ id: 'uno', name: 'Uno' });
  const api = { deleteFill: vi.fn(), createCar: vi.fn() };
  const cars = signal<Car[]>([celta]);
  const chosen = signal('celta');
  const store = {
    cars,
    car: () => cars().find(({ id }) => id === chosen()) ?? cars()[0] ?? null,
    fills: signal<Fill[]>([]),
    carsLoaded: signal(true),
    carsFailed: signal(false),
    fillsLoaded: signal(true),
    fillsFailed: signal(false),
    chooseCar: vi.fn((id: string) => chosen.set(id)),
    carsSaved: vi.fn(),
    fillsSaved: vi.fn(),
    reload: vi.fn(),
  };

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    vi.clearAllMocks();
    api.deleteFill.mockReturnValue(of(undefined));
    cars.set([celta]);
    chosen.set('celta');
    store.fills.set([buildFill(), buildFill({ id: 'a0', date: '2026-11-25', odometer: 221855 })]);
    store.carsLoaded.set(true);
    store.carsFailed.set(false);
    store.fillsLoaded.set(true);
    store.fillsFailed.set(false);
    TestBed.configureTestingModule({
      providers: [
        { provide: FuelingApi, useValue: api },
        { provide: FuelingStore, useValue: store },
      ],
    });
  });

  afterEach(() => {
    restoreDialogs();
    vi.unstubAllGlobals();
  });

  async function render(wide = false) {
    vi.stubGlobal('matchMedia', () => ({ matches: wide }));
    const fixture = TestBed.createComponent(FuelingPage);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const click = async (target: Element | null | undefined) => {
      (target as HTMLElement).click();
      await fixture.whenStable();
    };
    const status = () => element.querySelector('.status')?.textContent?.replace(/\s+/g, ' ').trim();
    return { fixture, element, click, status };
  }

  it('should list the fills as cards on the phone, without the wide button', async () => {
    const { element } = await render();

    expect(element.querySelectorAll('app-fill-card')).toHaveLength(2);
    expect(element.querySelector('app-fills-table, .add')).toBeNull();
    expect(element.querySelector('.car-name')?.textContent).toBe('Celta');
  });

  it('should list the fills in a table on the computer and ask for a new one', async () => {
    const { element, click } = await render(true);

    expect(element.querySelectorAll('app-fills-table tbody tr')).toHaveLength(2);
    expect(element.querySelector('app-fill-card')).toBeNull();

    await click(element.querySelector('.add'));

    expect(TestBed.inject(FillEditor).request()).toEqual({ fill: null });
  });

  it('should let choose among the cars', async () => {
    cars.set([celta, uno]);
    const { element, click } = await render();
    const chips = () => [...element.querySelectorAll<HTMLElement>('.chip')];

    expect(
      chips().map((chip) => [chip.textContent?.trim(), chip.getAttribute('aria-pressed')]),
    ).toEqual([
      ['Celta', 'true'],
      ['Uno', 'false'],
    ]);

    await click(chips()[1]);

    expect(store.chooseCar).toHaveBeenCalledWith('uno');
    expect(chips()[1].getAttribute('aria-pressed')).toBe('true');
  });

  it('should ask for the first car before anything else', async () => {
    cars.set([]);
    const { element } = await render(true);

    expect(element.querySelector('app-car-form')).not.toBeNull();
    expect(element.querySelector<HTMLButtonElement>('.add')?.disabled).toBe(true);
  });

  it('should explain how to add the first fill on each screen', async () => {
    store.fills.set([]);

    expect((await render()).status()).toBe(
      'Nenhum abastecimento ainda. Use o botão + para registrar o primeiro.',
    );
    expect((await render(true)).status()).toBe(
      'Nenhum abastecimento ainda. Use o botão Novo abastecimento para registrar o primeiro.',
    );
  });

  it('should tell while loading and offer to try again after a failure', async () => {
    store.carsLoaded.set(false);
    const { element, fixture, click, status } = await render();
    expect(status()).toBe('Carregando…');

    store.carsFailed.set(true);
    await fixture.whenStable();
    expect(status()).toContain('Não foi possível carregar os carros.');

    await click(element.querySelector('.inline-retry'));
    expect(store.reload).toHaveBeenCalledOnce();
  });

  it('should delete a fill after confirming', async () => {
    const { fixture, element, click } = await render(true);
    const table = fixture.debugElement.query((node) => node.name === 'app-fills-table');

    table.triggerEventHandler('deleteRequested', store.fills()[1]);
    await fixture.whenStable();
    const dialog = element.querySelector<HTMLDialogElement>('app-confirm-dialog dialog')!;

    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('25/11/2026');

    await click(dialog.querySelector('.danger'));

    expect(api.deleteFill).toHaveBeenCalledWith('celta', 'a0');
    expect(store.fillsSaved).toHaveBeenCalledOnce();
  });
});
