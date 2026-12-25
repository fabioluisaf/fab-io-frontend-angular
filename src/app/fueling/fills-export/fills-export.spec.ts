import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Car, Fill } from '../fueling';
import { FuelingStore } from '../fueling-store';
import { buildCar, buildFill } from '../testing/fueling-builder';
import { FillsExport } from './fills-export';

describe('FillsExport', () => {
  const { createObjectURL, revokeObjectURL } = URL;
  const store = {
    car: signal<Car | null>(buildCar({ name: 'Celta do Zé' })),
    fills: signal<Fill[]>([buildFill()]),
    fillsLoaded: signal(true),
  };

  beforeEach(() => {
    store.car.set(buildCar({ name: 'Celta do Zé' }));
    store.fills.set([buildFill()]);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 24, 12));
    URL.createObjectURL = vi.fn(() => 'blob:csv');
    URL.revokeObjectURL = vi.fn();
    TestBed.configureTestingModule({ providers: [{ provide: FuelingStore, useValue: store }] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
  });

  async function render() {
    const fixture = TestBed.createComponent(FillsExport);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const button = element.querySelector<HTMLButtonElement>('.add-button')!;
    const hint = () =>
      element.querySelector('.field-hint')?.textContent?.replace(/\s+/g, ' ').trim();

    return { button, hint };
  }

  it('should download the fills of the car in a file named with the car and today', async () => {
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    const { button, hint } = await render();

    expect(hint()).toBe(
      'Uma planilha CSV com todos os abastecimentos de Celta do Zé, nas mesmas colunas da planilha.',
    );

    button.click();

    expect(names).toEqual(['abastecimentos-celta-do-ze-2026-12-24.csv']);
    const [file] = vi.mocked(URL.createObjectURL).mock.calls[0] as [Blob];
    expect(file.type).toBe('text/csv;charset=utf-8');
    expect(await file.text()).toContain('07/12/2026,222186');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:csv');
  });

  it('should have nothing to download without fills or without a car', async () => {
    store.fills.set([]);
    expect((await render()).button.disabled).toBe(true);

    store.car.set(null);
    const { button, hint } = await render();

    expect(button.disabled).toBe(true);
    expect(hint()).toBe('Cadastre um carro para baixar os abastecimentos dele.');
  });
});
