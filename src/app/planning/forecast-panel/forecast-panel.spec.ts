import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { DataChanges } from '../../core/data-changes';
import { provideAppLocale } from '../../core/locale';
import { ExpensesApi } from '../../expenses/expenses-api';
import { buildExpense } from '../../expenses/testing/expense-builder';
import { RecurringStore } from '../../recurring/recurring-store';
import { buildRecurring } from '../../recurring/testing/recurring-builder';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { ForecastApi, ForecastMonth } from '../forecast-api';
import { ForecastPanel } from './forecast-panel';

describe('ForecastPanel', () => {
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
    },
    {
      month: '2027-01',
      realized: 0,
      installments: 300,
      planned: 0,
      recurring: 1300,
      total: 1600,
      estimated: true,
      items: [{ name: 'Seguro', amount: 1200, estimated: true, frequency: 'ANUAL' }],
    },
  ];
  const installment = { number: 2, count: 3, purchaseId: 'geladeira', purchaseAmount: 900 };
  const details = {
    expenses: [
      buildExpense({ id: 'estorno', name: 'Estorno', amount: -20, date: '2026-12-02' }),
      buildExpense({ id: 'parcela', name: 'Geladeira', amount: 300, installment }),
      buildExpense({
        id: 'patins',
        name: 'Roller Jam',
        amount: 60,
        date: '2026-12-05',
        realized: false,
      }),
      buildExpense({ id: 'senha', name: '1Password', amount: 40, date: null, realized: false }),
    ],
    pending: [],
  };
  const january = {
    expenses: [buildExpense({ id: 'parcela-3', name: 'Geladeira', amount: 300, installment })],
    pending: [
      { recurringId: 'seguro', date: '2027-01-10', automatic: false },
      { recurringId: 'luz', date: '2027-01-10', automatic: true },
    ],
  };
  const recurring = [
    buildRecurring({ id: 'seguro', name: 'Seguro', amount: 1200, estimated: true }),
    buildRecurring({ id: 'luz', name: 'Luz', amount: 100 }),
  ];
  const loadMonth = vi.fn<ForecastApi['loadMonth']>();
  const remove = vi.fn(() => of(undefined));
  let restoreDialogs: () => void;

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    remove.mockClear();
    loadMonth.mockReset();
    loadMonth.mockImplementation((month) => of(month === '2026-12' ? details : january));
  });

  afterEach(() => restoreDialogs());

  async function render(load: ForecastApi['load'] = () => of(months)) {
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        { provide: ForecastApi, useValue: { load, loadMonth } },
        { provide: ExpensesApi, useValue: { delete: remove } },
        {
          provide: RecurringStore,
          useValue: {
            loaded: signal(true),
            failed: signal(false),
            recurring: signal(recurring),
            reload: vi.fn(),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(ForecastPanel);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const text = (selector: string) =>
      [...element.querySelectorAll(selector)].map((item) =>
        item.textContent?.replace(/\s+/g, ' ').trim(),
      );
    const open = async (selector: string, index: number) => {
      const target = element.querySelectorAll<HTMLDetailsElement>(selector)[index];
      target.open = true;
      target.dispatchEvent(new Event('toggle'));
      await fixture.whenStable();
      await fixture.whenStable();
    };
    return { fixture, element, text, open };
  }

  it('should show each month on the same scale and highlight the yearly ones', async () => {
    const { element, text } = await render();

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
    expect(text('.legend li')).toEqual(['Realizado', 'Parcelas', 'Planejado', 'Recorrente']);
    expect(loadMonth).not.toHaveBeenCalled();
  });

  it('should open each part of the month with its own expenses', async () => {
    const { element, text, open } = await render();
    await open('.month', 0);

    expect(loadMonth).toHaveBeenCalledExactlyOnceWith('2026-12');
    expect(text('.entries-title')).toEqual([
      'Realizado-R$ 20,001',
      'ParcelasR$ 300,001',
      'PlanejadoR$ 100,002',
    ]);
    expect(text('.empty-part')).toEqual(['RecorrenteR$ 0,00']);
    expect(text('app-expense-card')).toEqual([]);
    expect(element.querySelector('.part-content')).toBeNull();

    await open('.entries', 1);
    expect(text('app-expense-card .name')).toEqual(['Geladeira']);
    expect(text('app-expense-card .amount')).toEqual(['R$ 300,00']);
    expect(text('app-expense-card .installment')).toEqual(['2/3']);
    expect(text('app-expense-card .tag').some((tag) => tag?.includes('·'))).toBe(true);

    await open('.entries', 2);
    expect(text('app-expense-card .name')).toEqual(['Geladeira', '1Password', 'Roller Jam']);
    expect(text('.day-label')[0]).toBe('Sem data definida');
    expect(text('.day-label')).toHaveLength(2);

    const colorOf = (item: Element) => (item as HTMLElement).style.getPropertyValue('--part-color');
    const sections = [...element.querySelectorAll('app-collapsible-section')].slice(1);
    expect(sections.map((item) => colorOf(item.querySelector('.part-content')!))).toEqual([
      'var(--color-chart-2)',
      'var(--color-chart-3)',
    ]);
    expect(sections.map((item) => colorOf(item.querySelector('.swatch')!))).toEqual([
      'var(--color-chart-2)',
      'var(--color-chart-3)',
    ]);
    expect([...element.querySelectorAll('.legend .swatch')].map(colorOf)).toEqual(
      [1, 2, 3, 4].map((index) => `var(--color-chart-${index})`),
    );
  });

  it('should list the forecast recurring ones and sum the selected across months', async () => {
    const { fixture, element, text, open } = await render();
    await open('.month', 1);
    await open('.entries', 1);

    expect(text('app-pending-occurrence-card .name')).toEqual(['Seguro', 'Luz']);
    expect(text('.day-label')).toHaveLength(1);
    element.querySelectorAll<HTMLInputElement>('.select')[0].click();
    await fixture.whenStable();

    await open('.month', 0);
    await open('.month:first-child .entries', 1);
    element.querySelector<HTMLInputElement>('app-expense-card .select')!.click();
    await fixture.whenStable();
    expect(text('app-selection-total')[0]).toContain('R$ 1.500,00');

    TestBed.inject(DataChanges).expenseSaved();
    await fixture.whenStable();
    expect(element.querySelector('app-selection-total')).toBeNull();
  });

  it('should confirm before deleting an expense and reload the open month', async () => {
    const { fixture, element, open } = await render();
    await open('.month', 0);

    fixture.componentInstance['confirmations'].delete(details.expenses[2]);
    await fixture.whenStable();
    expect(element.querySelector('dialog')?.textContent).toContain('"Roller Jam"');
    element.querySelector<HTMLButtonElement>('dialog .danger')!.click();
    await fixture.whenStable();

    expect(remove).toHaveBeenCalledWith(details.expenses[2]);
    expect(loadMonth).toHaveBeenCalledTimes(2);
  });

  it('should keep the totals and let the user retry when the month fails to load', async () => {
    loadMonth.mockReturnValueOnce(throwError(() => new Error('offline')));
    const { fixture, element, text, open } = await render();
    await open('.month', 0);

    expect(text('.entries-title')[1]).toBe('ParcelasR$ 300,00');
    expect(text('[role="alert"]')[0]).toContain('Não foi possível carregar os gastos do mês.');
    element.querySelector<HTMLButtonElement>('.inline-retry')!.click();
    await fixture.whenStable();
    expect(text('.entries-title')[1]).toBe('ParcelasR$ 300,001');
  });

  it('should let the user retry after a failure', async () => {
    const load = vi
      .fn<ForecastApi['load']>()
      .mockReturnValueOnce(throwError(() => new Error('offline')))
      .mockReturnValue(of(months));
    const { fixture, element, text } = await render(load);

    element.querySelector<HTMLButtonElement>('.inline-retry')!.click();
    await fixture.whenStable();

    expect(text('.month-heading')).toHaveLength(2);
  });
});
