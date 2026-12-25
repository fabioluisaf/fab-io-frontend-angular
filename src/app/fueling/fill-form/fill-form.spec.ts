import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Fill } from '../fueling';
import { FuelingApi } from '../fueling-api';
import { FuelingStore } from '../fueling-store';
import { buildCar, buildFill } from '../testing/fueling-builder';
import { FillForm } from './fill-form';

describe('FillForm', () => {
  const latest = buildFill();
  const older = buildFill({ id: 'a0', date: '2026-11-25', odometer: 221855 });
  const api = { createFill: vi.fn(), updateFill: vi.fn() };
  const store = {
    car: signal(buildCar()),
    fills: signal<Fill[]>([latest, older]),
    fillsSaved: vi.fn(),
  };

  beforeEach(() => {
    api.createFill.mockReset().mockReturnValue(of(latest));
    api.updateFill.mockReset().mockReturnValue(of(latest));
    store.fillsSaved.mockClear();
    store.fills.set([latest, older]);
    TestBed.configureTestingModule({
      providers: [
        { provide: FuelingApi, useValue: api },
        { provide: FuelingStore, useValue: store },
      ],
    });
  });

  async function render(fill: Fill | null = null) {
    const fixture = TestBed.createComponent(FillForm);
    fixture.componentRef.setInput('fill', fill);
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const inputs = () => [...element.querySelectorAll<HTMLInputElement>('input.field-input')];
    const type = async (index: number, text: string) => {
      inputs()[index].value = text;
      inputs()[index].dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
    };
    const submit = async () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();
    };
    const errors = () =>
      [...element.querySelectorAll('.field-error')].map(({ textContent }) => textContent);
    const total = () => element.querySelector('.total')?.textContent?.replace(/\s+/g, ' ').trim();
    return { element, inputs, type, submit, errors, total, saved };
  }

  it('should start a new fill with the last prices and the last odometer as a hint', async () => {
    const { inputs, total } = await render();

    expect(inputs().map(({ value }) => value)).toEqual(['', '6,25', '', '4,14', '']);
    expect(inputs()[0].placeholder).toBe('Último: 222186');
    expect(total()).toMatch(/0[.,]00/);
  });

  it('should show the total while typing and create the fill', async () => {
    const { type, submit, errors, total, saved } = await render();

    await type(0, '222500');
    await type(2, '20');
    await type(4, '10,5');

    expect(total()).toMatch(/168[.,]47/);
    expect(total()).toMatch(/30[.,]5 L/);

    await submit();

    expect(errors()).toEqual([]);
    expect(api.createFill).toHaveBeenCalledWith(
      'celta',
      expect.objectContaining({
        odometer: 222500,
        gasolinePrice: 6.25,
        gasolineLiters: 20,
        ethanolPrice: 4.14,
        ethanolLiters: 10.5,
      }),
    );
    expect(store.fillsSaved).toHaveBeenCalledOnce();
    expect(saved).toHaveBeenCalledOnce();
  });

  it('should show the fill being edited and save the changes', async () => {
    const { inputs, type, submit } = await render(older);

    expect(inputs().map(({ value }) => value)).toEqual(['221855', '6,25', '24,391', '4,14', '10']);
    expect(inputs()[0].placeholder).toBe('Último: 222186');

    await type(4, '');
    await submit();

    expect(api.updateFill).toHaveBeenCalledWith(
      'celta',
      'a0',
      expect.objectContaining({ date: '2026-11-25', odometer: 221855, ethanolLiters: 0 }),
    );
    expect(api.createFill).not.toHaveBeenCalled();
  });

  it('should point what is wrong only after trying to save', async () => {
    const { type, submit, errors } = await render();
    await type(0, '221000');
    expect(errors()).toEqual([]);

    await submit();

    expect(errors()).toEqual(['Fora de ordem com outro abastecimento', 'Informe os litros']);
    expect(api.createFill).not.toHaveBeenCalled();

    await type(0, '222500');
    await type(2, '40');
    await type(4, '20');

    expect(errors()).toEqual(['Passa do tanque', 'Passa do tanque']);
  });

  it('should tell when the server refuses the fill', async () => {
    api.createFill.mockReturnValue(throwError(() => new Error('recusado')));
    const { element, type, submit, saved } = await render();

    await type(0, '222500');
    await type(2, '20');
    await submit();

    expect(element.querySelector('.form-error')?.textContent).toContain(
      'Não foi possível salvar o abastecimento',
    );
    expect(saved).not.toHaveBeenCalled();
    expect(store.fillsSaved).not.toHaveBeenCalled();
  });
});
