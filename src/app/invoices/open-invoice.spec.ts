import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ExpensesApi } from '../expenses/expenses-api';
import { buildExpense } from '../expenses/testing/expense-builder';
import { PaymentMethodsApi } from '../payment-methods/payment-methods-api';
import { RecurringApi } from '../recurring/recurring-api';
import { buildRecurring } from '../recurring/testing/recurring-builder';
import { Invoice } from './invoice';
import { InvoicesApi } from './invoices-api';
import { OpenInvoice } from './open-invoice';

describe('OpenInvoice', () => {
  afterEach(() => vi.useRealTimers());

  async function load(today: Date, invoices: Invoice[]): Promise<OpenInvoice> {
    vi.useFakeTimers({ now: today, toFake: ['Date'] });
    TestBed.configureTestingModule({
      providers: [
        OpenInvoice,
        {
          provide: PaymentMethodsApi,
          useValue: {
            list: () =>
              of([
                { id: 'nu', name: 'Nubank', paymentType: 'CREDITO', closingDay: 14, dueDay: 20 },
              ]),
          },
        },
        { provide: InvoicesApi, useValue: { list: () => of(invoices) } },
        {
          provide: RecurringApi,
          useValue: {
            list: () =>
              of([
                buildRecurring({ id: 'luz', amount: 30, estimated: true, paymentMethodId: 'nu' }),
                buildRecurring({ id: 'pix', amount: 1000, paymentMethodId: 'pix' }),
              ]),
            listPending: (from: string, to: string) =>
              of(
                ['2026-12-01', '2026-12-13', '2026-12-14', '2027-01-13']
                  .filter((date) => date >= from && date <= to)
                  .flatMap((date) =>
                    ['luz', 'pix'].map((recurringId) => ({ recurringId, date, automatic: false })),
                  ),
              ),
          },
        },
        {
          provide: ExpensesApi,
          useValue: {
            listByInvoice: () =>
              of({
                realized: ['01', '03', '02', '05', '04', '06'].map((day) =>
                  buildExpense({ id: day, date: `2026-12-${day}` }),
                ),
                planned: [buildExpense({ amount: 50 })],
              }),
          },
        },
      ],
    });
    const open = TestBed.inject(OpenInvoice);
    for (let step = 0; step < 3; step++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    return open;
  }

  const november = {
    id: 'nov',
    closingDate: '2026-11-14',
    dueDate: '2026-11-20',
    total: 10,
    planned: 0,
  };
  const december = {
    id: 'dez',
    closingDate: '2026-12-14',
    dueDate: '2026-12-20',
    total: 908,
    planned: 50,
  };

  it('should follow the open invoice, its planned total and its newest expenses', async () => {
    const open = await load(new Date(2026, 10, 30), [november, december]);

    expect(open.invoice()?.id).toBe('dez');
    expect(open.daysToClose()).toBe(14);
    expect(open.plan()).toEqual({ total: 1018, estimated: true });
    expect(open.recent().map(({ id }) => id)).toEqual(['06', '05', '04', '03', '02']);
  });

  it('should move on to the next invoice on the closing day even without expenses', async () => {
    const open = await load(new Date(2026, 11, 14), [november, december]);

    expect(open.invoice()).toEqual({
      id: '',
      closingDate: '2027-01-14',
      dueDate: '2027-01-20',
      total: 0,
      planned: 0,
    });
    expect(open.plan().total).toBe(60);
    expect(open.recent()).toEqual([]);
  });
});
