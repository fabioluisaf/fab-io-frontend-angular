import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { provideAppLocale } from '../../core/locale';
import { ForecastApi, ForecastMonth } from '../forecast-api';
import { ForecastPanel } from './forecast-panel';

describe('ForecastPanel', () => {
  const seguro = {
    name: 'Seguro',
    description: null,
    date: '2027-01-10',
    amount: 1200,
    estimated: true,
    frequency: 'ANUAL' as const,
  };
  const months: ForecastMonth[] = [
    {
      month: '2026-12',
      realized: -20,
      installments: 300,
      planned: 100,
      recurring: 0,
      total: 380,
      estimated: false,
      items: [],
      plannedItems: [
        { name: 'Roller Jam', description: 'Entrada', date: '2026-12-05', amount: 60 },
        { name: '1Password', description: null, date: null, amount: 40 },
      ],
    },
    {
      month: '2027-01',
      realized: 0,
      installments: 300,
      planned: 0,
      recurring: 1300,
      total: 1600,
      estimated: true,
      items: [seguro],
      plannedItems: [],
    },
  ];

  async function render(load: () => ReturnType<ForecastApi['load']>) {
    TestBed.configureTestingModule({
      providers: [provideAppLocale(), { provide: ForecastApi, useValue: { load } }],
    });
    const fixture = TestBed.createComponent(ForecastPanel);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const text = (selector: string) =>
      [...element.querySelectorAll(selector)].map((item) =>
        item.textContent?.replace(/\s+/g, ' ').trim(),
      );
    return { fixture, element, text };
  }

  it('should show each month on the same scale and highlight the yearly ones', async () => {
    const { element, text } = await render(() => of(months));

    expect(text('.totals dd')).toEqual(['~R$ 1.980,00', '~R$ 990,00', 'Janeiro de 2027']);
    expect(text('.month-heading')).toEqual([
      'Dezembro de 2026R$ 380,00',
      'Janeiro de 2027~R$ 1.600,00',
    ]);
    expect(text('.yearly')).toEqual(['Anual: Seguro · ~R$ 1.200,00']);
    const shares = [...element.querySelectorAll<HTMLElement>('.segment')].map((segment) => [
      segment.title.replace(/\s/g, ' '),
      segment.style.flexBasis,
    ]);
    expect(shares).toEqual([
      ['Parcelas: R$ 300,00', '18.75%'],
      ['Planejado: R$ 100,00', '6.25%'],
      ['Parcelas: R$ 300,00', '18.75%'],
      ['Recorrente: R$ 1.300,00', '81.25%'],
    ]);
    expect(element.querySelector('.breakdown td')?.textContent).toContain('20,00');
    expect(text('.items li')).toEqual([
      'Roller Jam Entrada 05/12 R$ 60,00',
      '1Password Sem data R$ 40,00',
      'Seguro 10/01~R$ 1.200,00',
    ]);
    expect(text('.legend li')).toEqual(['Realizado', 'Parcelas', 'Planejado', 'Recorrente']);
  });

  it('should let the user retry after a failure', async () => {
    const load = vi
      .fn<() => ReturnType<ForecastApi['load']>>()
      .mockReturnValueOnce(throwError(() => new Error('offline')))
      .mockReturnValue(of(months));
    const { fixture, element, text } = await render(load);

    element.querySelector<HTMLButtonElement>('.inline-retry')!.click();
    await fixture.whenStable();

    expect(text('.month-heading')).toHaveLength(2);
  });
});
