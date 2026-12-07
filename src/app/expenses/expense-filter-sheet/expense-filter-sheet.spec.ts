import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { ExpenseFilters } from '../expense-filters';
import { ExpensesApi } from '../expenses-api';
import { ExpenseFilterSheet } from './expense-filter-sheet';

const institution = { id: 'nu', name: 'Nubank', iconUrl: null, color: null };

function method(id: string, name: string, paymentType: string, usageCount = 0) {
  return { id, name, paymentType, institution, closingDay: null, dueDay: null, usageCount };
}

describe('ExpenseFilterSheet', () => {
  let restoreDialogs: () => void;
  let listMethods: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    listMethods = vi.fn(() =>
      of([method('pix', 'Pix Nubank', 'PIX'), method('cartao', 'Cartão Nubank', 'CREDITO', 5)]),
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: PaymentMethodsApi, useValue: { list: listMethods } },
        {
          provide: ExpensesApi,
          useValue: { listCategories: () => of(['Mercado', 'Casa', 'Saúde']) },
        },
      ],
    });
  });

  afterEach(() => restoreDialogs());

  async function openSheet() {
    const fixture = TestBed.createComponent(ExpenseFilterSheet);
    fixture.detectChanges();
    fixture.componentInstance.open();
    await fixture.whenStable();
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const section = (title: string) =>
      [...element.querySelectorAll<HTMLElement>('.section')].find(
        (candidate) => candidate.querySelector('.section-title')?.textContent === title,
      )!;
    const chips = (title: string) =>
      [...section(title).querySelectorAll<HTMLButtonElement>('.chip')].map((chip) => ({
        label: chip.textContent?.trim(),
        pressed: chip.getAttribute('aria-pressed'),
        button: chip,
      }));
    const search = async (title: string, query: string) => {
      const input = section(title).querySelector<HTMLInputElement>('.search-input')!;
      input.value = query;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, element, section, chips, search };
  }

  it('should load only when opened and hide the control bar meanwhile', async () => {
    const fixture = TestBed.createComponent(ExpenseFilterSheet);
    fixture.detectChanges();
    expect(listMethods).not.toHaveBeenCalled();

    fixture.componentInstance.open();
    await fixture.whenStable();

    expect(listMethods).toHaveBeenCalledOnce();
    expect(TestBed.inject(ControlBarState).hidden()).toBe(true);
  });

  it('should list methods by type and categories by name in their own sections', async () => {
    const { chips } = await openSheet();

    expect(chips('Métodos de pagamento').map((chip) => chip.label)).toEqual([
      'Cartão Nubank',
      'Pix Nubank',
    ]);
    expect(chips('Categorias').map((chip) => chip.label)).toEqual(['Casa', 'Mercado', 'Saúde']);
  });

  it('should toggle the filters and show which ones are active', async () => {
    const { fixture, chips } = await openSheet();
    const filters = TestBed.inject(ExpenseFilters);

    chips('Métodos de pagamento')[1].button.click();
    chips('Categorias')[0].button.click();
    fixture.detectChanges();

    expect(filters.active()).toEqual([
      { kind: 'payment', id: 'pix', label: 'Pix Nubank', institution },
      { kind: 'category', id: 'Casa', label: 'Casa' },
    ]);
    expect(chips('Métodos de pagamento')[1].pressed).toBe('true');
    expect(chips('Categorias')[0].pressed).toBe('true');

    chips('Categorias')[0].button.click();
    fixture.detectChanges();
    expect(filters.active()).toHaveLength(1);
    expect(chips('Categorias')[0].pressed).toBe('false');
  });

  it('should search each section on its own, ignoring accents', async () => {
    const { section, chips, search } = await openSheet();

    await search('Categorias', 'saude');
    expect(chips('Categorias').map((chip) => chip.label)).toEqual(['Saúde']);
    expect(chips('Métodos de pagamento')).toHaveLength(2);

    await search('Métodos de pagamento', 'pix');
    expect(chips('Métodos de pagamento').map((chip) => chip.label)).toEqual(['Pix Nubank']);

    await search('Categorias', 'xyz');
    expect(section('Categorias').querySelector('.status')?.textContent).toBe(
      'Nenhuma categoria encontrada.',
    );
  });
});
