import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { ExpenseFilter } from '../expense';
import { ExpenseFilters } from '../expense-filters';
import { ExpensesApi } from '../expenses-api';
import { ExpenseFilterOptions } from './expense-filter-options';

describe('ExpenseFilterOptions', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function render(wide: boolean) {
    vi.stubGlobal('matchMedia', () => ({
      matches: wide,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    TestBed.configureTestingModule({
      providers: [
        { provide: PaymentMethodsApi, useValue: { list: () => of([]) } },
        {
          provide: ExpensesApi,
          useValue: { listCategories: () => of(['Casa', 'Mercado', 'Roupa']) },
        },
      ],
    });
    const fixture = TestBed.createComponent(ExpenseFilterOptions);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const pick = async (category: string) => {
      TestBed.inject(ExpenseFilters).toggle({ kind: 'category', id: category, label: category });
      await fixture.whenStable();
    };
    const picked = () =>
      [...element.querySelectorAll('.picked-count')].map((part) => part.textContent);
    return { element, pick, picked };
  }

  it('should count the picked filters next to their own section on wide screens', async () => {
    const { pick, picked } = await render(true);
    expect(picked()).toEqual([]);

    await pick('Casa');
    expect(picked()).toEqual(['· 1 selecionada']);

    await pick('Mercado');
    expect(picked()).toEqual(['· 2 selecionadas']);
  });

  it('should clear only the filters of the chosen section', async () => {
    const { element, pick } = await render(true);
    const filters = TestBed.inject(ExpenseFilters);
    const method: ExpenseFilter = {
      kind: 'payment',
      id: 'pix',
      label: 'Pix',
      institution: { id: 'nu', name: 'Nubank', iconUrl: null, color: null },
    };
    filters.toggle(method);
    await pick('Casa');
    await pick('Mercado');

    element.querySelector<HTMLButtonElement>('button[aria-label="Limpar categorias"]')!.click();

    expect(filters.active()).toEqual([method]);
  });

  it('should not count the picked filters on narrow screens', async () => {
    const { pick, picked } = await render(false);

    await pick('Casa');

    expect(picked()).toEqual([]);
  });
});
