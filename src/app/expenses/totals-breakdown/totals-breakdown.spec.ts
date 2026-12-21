import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { provideAppLocale } from '../../core/locale';
import { InvoicesApi } from '../../invoices/invoices-api';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { TotalsBreakdown } from './totals-breakdown';

describe('TotalsBreakdown', () => {
  const card = (id: string) => ({
    id,
    name: id,
    paymentType: 'CREDITO',
    institution: { id, name: id, iconUrl: null, color: null },
    closingDay: 14,
    dueDay: 20,
  });

  async function render(cards: unknown[], inputs: Record<string, unknown> = {}) {
    const listInvoices = vi.fn(() => of([]));
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        provideRouter([]),
        { provide: PaymentMethodsApi, useValue: { list: () => of(cards) } },
        { provide: InvoicesApi, useValue: { list: listInvoices } },
      ],
    });
    const fixture = TestBed.createComponent(TotalsBreakdown);
    const values = {
      filtering: false,
      filteredTotal: null,
      ...inputs,
    };
    Object.entries(values).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const text = (selector: string) =>
      element.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
    return { fixture, element, text, listInvoices };
  }

  it('should keep the filtered line while it is empty', async () => {
    const { element, text } = await render([]);

    expect(text('.filtered')).toBe('Filtrados—');
    expect(element.querySelector('.clear')).toBeNull();
    expect(element.querySelector('.invoices')).toBeNull();
  });

  it('should show the filtered total and ask to clear it', async () => {
    const { fixture, element, text } = await render([], {
      filtering: true,
      filteredTotal: 120.5,
    });
    const filtersCleared = vi.fn();
    fixture.componentInstance.filtersCleared.subscribe(filtersCleared);

    expect(text('.filtered')).toBe('FiltradosR$ 120,50');

    element.querySelector<HTMLButtonElement>('.filtered .clear')!.click();
    expect(filtersCleared).toHaveBeenCalledOnce();
  });

  it('should show the selected total in place of the filtered one', async () => {
    const { fixture, element, text } = await render([], {
      filtering: true,
      filteredTotal: 120.5,
      selectedCount: 2,
      selectedTotal: 35.4,
    });
    const selectionCleared = vi.fn();
    fixture.componentInstance.selectionCleared.subscribe(selectionCleared);

    expect(element.querySelector('.filtered')).toBeNull();
    expect(text('.selected')).toBe('Selecionados 2 gastos R$ 35,40');

    element.querySelector<HTMLButtonElement>('.selected .clear')!.click();
    expect(selectionCleared).toHaveBeenCalledOnce();
  });

  it('should add up the open invoices of every card and link to them', async () => {
    const { element, text, listInvoices } = await render([card('nu'), card('inter')]);

    expect(listInvoices.mock.calls).toEqual([['nu'], ['inter']]);
    expect(text('.invoices')).toMatch(
      /^Faturas abertas próxima fecha (hoje|em \d+ dias?)R\$ 0,00$/,
    );
    expect(element.querySelector('.invoices')?.getAttribute('href')).toBe('/gastos/faturas');
  });
});
