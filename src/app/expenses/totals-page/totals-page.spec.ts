import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { provideAppLocale } from '../../core/locale';
import { InvoicesApi } from '../../invoices/invoices-api';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { ExpenseFilters } from '../expense-filters';
import { ExpensesApi } from '../expenses-api';
import { buildMonthTotals } from '../testing/month-totals-builder';
import { currentPeriodKey } from '../timeline';
import { TotalsPage } from './totals-page';

describe('TotalsPage', () => {
  async function render() {
    Element.prototype.scrollTo = vi.fn();
    const getMonthTotals = vi.fn(() => of(buildMonthTotals()));
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        provideRouter([]),
        {
          provide: ExpensesApi,
          useValue: {
            getMonthTotals,
            getFilteredTotals: () => of({ realized: 12, planned: 30 }),
            listPeriods: () => of([{ year: 2020, month: 1 }]),
          },
        },
        { provide: PaymentMethodsApi, useValue: { list: () => of([]) } },
        { provide: InvoicesApi, useValue: { list: () => of([]) } },
      ],
    });
    const fixture = TestBed.createComponent(TotalsPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, getMonthTotals };
  }

  it('should start at the current month and load the month picked in the strip', async () => {
    const { fixture, element, getMonthTotals } = await render();
    expect(getMonthTotals).toHaveBeenLastCalledWith(currentPeriodKey());

    element.querySelector<HTMLButtonElement>('[data-period="2020-01"]')!.click();
    await fixture.whenStable();

    expect(getMonthTotals).toHaveBeenLastCalledWith('2020-01');
  });

  it('should filter from the totals and lead to the filtered expenses', async () => {
    const { fixture, element } = await render();
    const casa = [...element.querySelectorAll<HTMLButtonElement>('.row-button')].find((button) =>
      button.textContent?.includes('Casa'),
    )!;

    casa.click();
    await fixture.whenStable();

    expect(TestBed.inject(ExpenseFilters).active()).toEqual([
      { kind: 'category', id: 'Casa', label: 'Casa' },
    ]);
    expect(element.querySelector('.filtered')?.textContent).toMatch(/R\$\s12,00/);
    expect(element.querySelector('.open-expenses')?.getAttribute('href')).toBe('/gastos');

    element.querySelector<HTMLButtonElement>('.filtered .clear')!.click();
    await fixture.whenStable();
    expect(element.querySelector('.open-expenses')).toBeNull();
  });
});
