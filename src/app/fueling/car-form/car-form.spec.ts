import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { FuelingApi } from '../fueling-api';
import { buildCar } from '../testing/fueling-builder';
import { CarForm } from './car-form';

describe('CarForm', () => {
  const api = { createCar: vi.fn(), updateCar: vi.fn() };

  beforeEach(() => {
    api.createCar.mockReset().mockReturnValue(of(buildCar()));
    api.updateCar.mockReset().mockReturnValue(of(buildCar()));
    TestBed.configureTestingModule({ providers: [{ provide: FuelingApi, useValue: api }] });
  });

  async function render(car = buildCar() as ReturnType<typeof buildCar> | null) {
    const fixture = TestBed.createComponent(CarForm);
    fixture.componentRef.setInput('car', car);
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const inputs = () => [...element.querySelectorAll<HTMLInputElement>('.field-input')];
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
    return { element, inputs, type, submit, errors, saved };
  }

  it('should create a car from what was typed', async () => {
    const { type, submit, errors, saved } = await render(null);

    await type(0, ' Celta ');
    await type(1, '54');
    await type(2, '48,19');
    await submit();

    expect(errors()).toEqual([]);
    expect(api.createCar).toHaveBeenCalledWith({
      name: 'Celta',
      tankLiters: 54,
      initialEthanolShare: 0.4819,
    });
    expect(saved).toHaveBeenCalledWith(buildCar());
  });

  it('should show the car being edited and save the changes', async () => {
    const { inputs, type, submit } = await render();

    expect(inputs().map(({ value }) => value)).toEqual(['Celta', '54', '48,19']);

    await type(1, '50,5');
    await submit();

    expect(api.updateCar).toHaveBeenCalledWith('celta', {
      name: 'Celta',
      tankLiters: 50.5,
      initialEthanolShare: 0.4819,
    });
    expect(api.createCar).not.toHaveBeenCalled();
  });

  it('should point what is missing only after trying to save', async () => {
    const { type, submit, errors } = await render(null);
    await type(2, '120');
    expect(errors()).toEqual([]);

    await submit();

    expect(errors()).toEqual(['Informe o nome', 'Informe os litros', 'De 0 a 100']);
    expect(api.createCar).not.toHaveBeenCalled();
  });

  it('should tell when the server refuses the car', async () => {
    api.updateCar.mockReturnValue(throwError(() => new Error('tanque menor')));
    const { element, submit, saved } = await render();

    await submit();

    expect(element.querySelector('.form-error')?.textContent).toContain(
      'Não foi possível salvar o carro',
    );
    expect(saved).not.toHaveBeenCalled();
  });
});
