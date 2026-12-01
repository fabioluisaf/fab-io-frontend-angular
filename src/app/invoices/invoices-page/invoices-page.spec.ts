import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { DataChanges } from '../../core/data-changes';
import { provideAppLocale } from '../../core/locale';
import { Expense } from '../../expenses/expense';
import { ExpensesApi } from '../../expenses/expenses-api';
import { buildExpense } from '../../expenses/testing/expense-builder';
import { PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { PendingDate } from '../../recurring/recurring';
import { RecurringApi } from '../../recurring/recurring-api';
import { buildRecurring } from '../../recurring/testing/recurring-builder';
import { Invoice } from '../invoice';
import { InvoicesApi } from '../invoices-api';
import { InvoicesPage } from './invoices-page';

function card(id: string, name: string, usageCount: number): PaymentMethod {
  return {
    id,
    name,
    paymentType: 'CREDITO',
    institution: { id: 'nu', name: 'Nubank', iconUrl: null, color: '#820AD1' },
    closingDay: 14,
    dueDay: 21,
    usageCount,
  };
}

describe('InvoicesPage', () => {
  let invoicesByCard: Record<string, Invoice[]>;
  let entries: Record<string, { realized: Expense[]; planned: Expense[] }>;
  let pending: PendingDate[];

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 10, 20), toFake: ['Date'] });
    pending = [];
    invoicesByCard = {
      nubank: [
        { id: 'nov', closingDate: '2026-11-14', dueDate: '2026-11-21', total: 120, planned: 0 },
        {
          id: 'dez',
          closingDate: '2026-12-14',
          dueDate: '2026-12-21',
          total: 657.08,
          planned: 300,
        },
        { id: 'jan', closingDate: '2027-01-14', dueDate: '2027-01-21', total: 0, planned: 0 },
      ],
      caixa: [],
    };
    entries = {
      dez: {
        realized: [buildExpense({ id: 'r', name: 'Mercado', amount: 657.08 })],
        planned: [
          buildExpense({
            id: 'p',
            name: 'Geladeira',
            amount: 300,
            realized: false,
            installment: { number: 2, count: 10, purchaseId: 'compra', purchaseAmount: 3000 },
          }),
        ],
      },
      nov: { realized: [], planned: [] },
    };
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        {
          provide: PaymentMethodsApi,
          useValue: {
            list: () =>
              of([
                card('caixa', 'Crédito Caixa', 2),
                { ...card('pix', 'Pix', 50), paymentType: 'PIX' },
                card('nubank', 'Cartao Nubank', 9),
              ]),
          },
        },
        { provide: InvoicesApi, useValue: { list: (id: string) => of(invoicesByCard[id]) } },
        {
          provide: RecurringApi,
          useValue: {
            list: () =>
              of([
                buildRecurring({
                  id: 'patins',
                  name: 'Roller Jam',
                  amount: 40,
                  estimated: true,
                  automatic: false,
                  category: 'Patins',
                  paymentMethodId: 'nubank',
                }),
                buildRecurring({ id: 'outro', amount: 999, paymentMethodId: 'caixa' }),
              ]),
            listPending: (from: string, to: string) =>
              of(pending.filter(({ date }) => date >= from && date <= to)),
          },
        },
        {
          provide: ExpensesApi,
          useValue: {
            listByInvoice: (id: string) => of(entries[id] ?? { realized: [], planned: [] }),
          },
        },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  async function render() {
    const fixture = TestBed.createComponent(InvoicesPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('should open on the most used card and its open invoice', async () => {
    const { element } = await render();

    expect(
      [...element.querySelectorAll('.cards label.option')].map((option) =>
        option.textContent?.trim(),
      ),
    ).toEqual(['Cartao Nubank', 'Crédito Caixa']);
    expect(
      [...element.querySelectorAll('app-month-strip .month')].map((month) =>
        month.getAttribute('aria-label'),
      ),
    ).toEqual(['novembro de 2026', 'dezembro de 2026', 'janeiro de 2027']);
    expect(
      element
        .querySelector('app-month-strip .month[aria-pressed="true"]')
        ?.getAttribute('aria-label'),
    ).toBe('dezembro de 2026');
    expect(element.querySelector('.summary-title')?.textContent).toBe('Fatura de dezembro de 2026');
    expect(element.querySelector('.status-chip')?.textContent?.trim()).toBe('Aberta');
    expect(element.querySelector('.summary-total')?.textContent).toMatch(/R\$\s657,08/);
    expect(element.querySelector('.summary-planned')?.textContent).toMatch(
      /de R\$\s957,08 planejados/,
    );
  });

  it('should list the invoice entries showing the installment of that invoice', async () => {
    const { element } = await render();

    expect(
      [...element.querySelectorAll('.entries-title')].map((title) =>
        ['.entries-name', '.entries-total', '.entries-count'].map((part) =>
          title.querySelector(part)?.textContent?.replace(/\s/g, ' ').trim(),
        ),
      ),
    ).toEqual([
      ['Parcelas', 'R$ 300,00', '1'],
      ['Realizados', 'R$ 657,08', '1'],
    ]);
    expect(element.querySelector('.day-label')?.textContent).toContain('19 de nov de 2026');
    const installment = element.querySelectorAll('app-expense-card')[0];
    expect(installment.querySelector('.heading .installment')?.textContent?.trim()).toBe('2/10');
    expect(installment.querySelector('.amount .installment')).toBeNull();
    expect(installment.querySelector('.amount-value')?.textContent).toMatch(/R\$\s300,00/);
  });

  it('should count the recurring ones of that card and invoice as planned', async () => {
    pending = [
      { recurringId: 'patins', date: '2026-11-13', automatic: false },
      { recurringId: 'patins', date: '2026-11-25', automatic: false },
      { recurringId: 'outro', date: '2026-11-25', automatic: false },
      { recurringId: 'patins', date: '2026-12-13', automatic: false },
      { recurringId: 'patins', date: '2026-12-14', automatic: false },
    ];
    const { fixture, element } = await render();
    await fixture.whenStable();
    const text = (selector: string) =>
      [...element.querySelectorAll(selector)].map((item) =>
        item.textContent?.replace(/\s+/g, ' ').trim(),
      );

    expect(text('.summary-planned')).toEqual(['de ~R$ 1.037,08 planejados']);
    expect(text('.entries-title')).toEqual([
      'ParcelasR$ 300,001',
      'Recorrentes~R$ 80,002',
      'RealizadosR$ 657,081',
    ]);
    expect(text('app-pending-occurrence-card .name')).toEqual(['Roller Jam', 'Roller Jam']);

    element
      .querySelectorAll<HTMLInputElement>('app-pending-occurrence-card .select')
      .forEach((checkbox) => checkbox.click());
    await fixture.whenStable();
    expect(text('app-selection-total .selection-total')).toEqual(['R$ 80,00']);

    const search = element.querySelector<HTMLInputElement>('.search-input')!;
    search.value = 'roller';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(text('.entries-name')).toEqual(['Recorrentes']);
    expect(text('.filtered-total')[0]).toMatch(/R\$ 0,00 de R\$ 80,00 planejados/);
    expect(element.textContent).not.toContain('Nenhum gasto encontrado.');
  });

  it('should draw each month with the same planned total as its invoice', async () => {
    pending = [
      { recurringId: 'patins', date: '2026-11-25', automatic: false },
      { recurringId: 'outro', date: '2026-11-25', automatic: false },
      { recurringId: 'patins', date: '2026-12-14', automatic: false },
    ];
    const listPending = vi.spyOn(TestBed.inject(RecurringApi), 'listPending');
    const { fixture, element } = await render();
    await fixture.whenStable();

    const months = [...element.querySelectorAll<HTMLElement>('app-month-strip .month')];
    expect(months.map(({ title }) => title.replace(/\s/g, ' '))).toEqual([
      'R$ 120,00 planejados',
      '~R$ 997,08 planejados',
      '~R$ 40,00 planejados',
    ]);
    const sizes = months.map((month) =>
      Number.parseFloat(month.querySelector<HTMLElement>('.bar')!.style.blockSize),
    );
    expect(sizes[0]).toBeCloseTo((120 / 997.08) * 100, 2);
    expect(sizes[1]).toBe(100);
    expect(sizes[2]).toBeCloseTo((40 / 997.08) * 100, 2);
    expect(element.querySelector('.summary-planned')?.textContent).toMatch(/~R\$\s997,08/);
    expect(listPending).toHaveBeenCalledExactlyOnceWith('2026-10-14', '2027-01-13');
  });

  it('should show an invoice that only has recurring ones', async () => {
    pending = [{ recurringId: 'patins', date: '2026-11-10', automatic: false }];
    const { fixture, element } = await render();

    element.querySelector<HTMLButtonElement>('app-month-strip .month')!.click();
    await fixture.whenStable();
    await fixture.whenStable();

    expect(element.textContent).not.toContain('Nenhum gasto nesta fatura.');
    expect(element.querySelectorAll('app-pending-occurrence-card')).toHaveLength(1);
  });

  it('should keep the expenses and offer a retry when the recurring ones fail to load', async () => {
    const listPending = vi
      .spyOn(TestBed.inject(RecurringApi), 'listPending')
      .mockReturnValueOnce(throwError(() => new Error('offline')));
    const { fixture, element } = await render();

    expect(element.querySelectorAll('app-expense-card')).toHaveLength(2);
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível carregar os recorrentes da fatura.',
    );
    element.querySelector<HTMLButtonElement>('.inline-retry')!.click();
    await fixture.whenStable();
    expect(listPending).toHaveBeenCalledTimes(2);
    expect(element.querySelector('[role="alert"]')).toBeNull();
  });

  it('should start with every section collapsed', async () => {
    const { element } = await render();

    const sections = [...element.querySelectorAll<HTMLDetailsElement>('details.entries')];
    expect(sections).toHaveLength(2);
    expect(sections.some(({ open }) => open)).toBe(false);
  });

  it('should keep the invoice, the open sections and the page mounted when the data changes', async () => {
    const { fixture, element } = await render();
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };

    const realized = element.querySelectorAll<HTMLDetailsElement>('details.entries')[1];
    realized.open = true;
    realized.dispatchEvent(new Event('toggle'));
    await settle();

    const reloadedInvoices = new Subject<Invoice[]>();
    const reloadedEntries = new Subject<{ realized: Expense[]; planned: Expense[] }>();
    vi.spyOn(TestBed.inject(InvoicesApi), 'list').mockReturnValue(reloadedInvoices);
    vi.spyOn(TestBed.inject(ExpensesApi), 'listByInvoice').mockReturnValue(reloadedEntries);
    TestBed.inject(DataChanges).expenseSaved();
    fixture.detectChanges();
    expect(element.querySelectorAll('details.entries')[1]).toBe(realized);

    reloadedInvoices.next(invoicesByCard['nubank']);
    fixture.detectChanges();
    reloadedEntries.next({
      ...entries['dez'],
      realized: [
        ...entries['dez'].realized,
        buildExpense({ id: 'n', name: 'Farmácia', amount: 40 }),
      ],
    });
    await settle();

    const sections = [...element.querySelectorAll<HTMLDetailsElement>('details.entries')];
    expect(sections.map(({ open }) => open)).toEqual([false, true]);
    expect(sections[1]).toBe(realized);
    expect(element.querySelector('.summary-title')?.textContent).toBe('Fatura de dezembro de 2026');
    expect(element.querySelectorAll('app-expense-card')).toHaveLength(3);
  });

  it('should filter the invoice entries by name and show the filtered total', async () => {
    const { fixture, element } = await render();

    const search = element.querySelector<HTMLInputElement>('.search-input')!;
    search.value = 'gela';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(element.querySelectorAll('app-expense-card')).toHaveLength(1);
    expect(element.querySelector('.filtered-total')?.textContent?.replace(/\s+/g, ' ')).toMatch(
      /1 gasto\s*R\$\s0,00 de R\$\s300,00 planejados/,
    );

    element.querySelector<HTMLButtonElement>('app-filtered-total .clear')!.click();
    fixture.detectChanges();
    expect(element.querySelectorAll('app-expense-card')).toHaveLength(2);
    expect(element.querySelector('.filtered-total')).toBeNull();
  });

  it('should switch invoices and cards', async () => {
    const { fixture, element } = await render();

    element.querySelector<HTMLButtonElement>('app-month-strip .month')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelector('.status-chip')?.textContent?.trim()).toBe('Fechada');
    expect(element.querySelector('.status')?.textContent).toBe('Nenhum gasto nesta fatura.');

    element.querySelectorAll<HTMLInputElement>('.cards input')[1].click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelector('.status')?.textContent).toBe(
      'Este cartão ainda não tem faturas.',
    );
  });

  it('should total the selected entries in a floating card until cleared or the invoice changes', async () => {
    const { fixture, element } = await render();
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const checkboxes = () => [...element.querySelectorAll<HTMLInputElement>('.select')];

    expect(element.querySelector('app-selection-total')).toBeNull();
    checkboxes().forEach((checkbox) => checkbox.click());
    await settle();
    expect(element.querySelector('.selection-label')?.textContent?.trim()).toBe('2 selecionados');
    expect(element.querySelector('.selection-total')?.textContent).toMatch(/R\$\s957,08/);

    checkboxes()[0].click();
    await settle();
    expect(element.querySelector('.selection-label')?.textContent?.trim()).toBe('1 selecionado');
    expect(element.querySelector('.selection-total')?.textContent).toMatch(/R\$\s657,08/);

    element.querySelector<HTMLButtonElement>('.selection-clear')!.click();
    await settle();
    expect(element.querySelector('app-selection-total')).toBeNull();
    expect(checkboxes().some(({ checked }) => checked)).toBe(false);

    checkboxes()[0].click();
    await settle();
    element.querySelector<HTMLButtonElement>('app-month-strip .month')!.click();
    await settle();
    expect(element.querySelector('app-selection-total')).toBeNull();
  });
});
