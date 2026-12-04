import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { EXPENSE_PAGE_SIZE, ExpensesApi } from './expenses/expenses-api';
import { expectedOpenInvoice, invoicePurchaseDates } from './invoices/invoice';
import { InvoicesApi } from './invoices/invoices-api';
import { PaymentMethod } from './payment-methods/payment-method';
import { PaymentMethodsApi } from './payment-methods/payment-methods-api';
import { PlannedGroupsApi } from './planned-groups/planned-groups-api';
import { OfflinePrefetch } from './offline-prefetch';
import { ForecastApi, ForecastMonth } from './planning/forecast-api';
import { RecurringApi } from './recurring/recurring-api';
import { Routine, Stretch } from './stretching/stretch';
import { StretchingApi } from './stretching/stretching-api';
import { todayIsoDate } from './shared/iso-date';

describe('OfflinePrefetch', () => {
  const list = vi.fn();
  const loadMonth = vi.fn();
  const listPending = vi.fn();
  const listSuggestions = vi.fn();
  const image = vi.fn();
  const catalog = vi.fn();
  const listMethods = vi.fn();
  const listInvoices = vi.fn();
  const listByInvoice = vi.fn();

  beforeEach(() => {
    list.mockReset().mockReturnValue(of({ items: [], hasNext: false }));
    loadMonth.mockReset().mockReturnValue(of({ expenses: [], pending: [] }));
    listPending.mockReset().mockReturnValue(of([]));
    listSuggestions.mockReset().mockReturnValue(throwError(() => new Error('fora do ar')));
    image.mockReset().mockReturnValue(of(new Blob()));
    catalog.mockReset().mockReturnValue(of([]));
    listMethods.mockReset().mockReturnValue(of([]));
    listInvoices.mockReset().mockReturnValue(of([]));
    listByInvoice.mockReset().mockReturnValue(of({ realized: [], planned: [] }));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ExpensesApi,
          useValue: {
            list,
            listPeriods: () => of([]),
            getMonthTotals: () => of({}),
            listPlanned: () => of([]),
            listByInvoice,
          },
        },
        { provide: PaymentMethodsApi, useValue: { list: listMethods } },
        { provide: InvoicesApi, useValue: { list: listInvoices } },
        { provide: PlannedGroupsApi, useValue: { list: () => of([]) } },
        { provide: RecurringApi, useValue: { list: () => of([]), listPending, listSuggestions } },
        {
          provide: StretchingApi,
          useValue: {
            version: () => of('1.1.0'),
            areas: () => throwError(() => new Error('fora do ar')),
            catalog,
            routines: () =>
              of([
                routine(['/a.webp', null, '/b.webp']),
                routine(['/b.webp', '/c.webp'], '/capa?v=1'),
              ]),
            image,
          },
        },
        {
          provide: ForecastApi,
          useValue: {
            load: () => of([{ month: '2026-12' }, { month: '2027-01' }] as ForecastMonth[]),
            loadMonth,
          },
        },
      ],
    });
  });

  it('should load the latest expenses and every part of the planning even when one fails', () => {
    TestBed.inject(OfflinePrefetch).run();

    expect(list).toHaveBeenCalledExactlyOnceWith('realized', 0, EXPENSE_PAGE_SIZE);
    expect(listSuggestions).toHaveBeenCalledOnce();
    expect(listPending.mock.calls.map(([, , key]) => key)).toEqual(['atrasados', 'proximos-meses']);
    expect(loadMonth.mock.calls).toEqual([['2026-12'], ['2027-01']]);
  });

  it('should keep the open invoice of each credit card with its recurring expenses', () => {
    const card = method('cartao', 'CREDITO', 14, 20);
    const open = expectedOpenInvoice(card, todayIsoDate())!;
    const purchases = invoicePurchaseDates(open, card)!;
    listMethods.mockReturnValue(of([method('pix', 'PIX', null, null), card]));
    listInvoices.mockReturnValue(of([{ ...open, id: 'aberta' }]));

    TestBed.inject(OfflinePrefetch).run();

    expect(listInvoices).toHaveBeenCalledExactlyOnceWith('cartao');
    expect(listByInvoice).toHaveBeenCalledExactlyOnceWith('aberta');
    expect(listPending).toHaveBeenCalledWith(purchases.from, purchases.to);
  });

  it('should load the stretching catalog, the routines and each routine image once', () => {
    TestBed.inject(OfflinePrefetch).run();

    expect(catalog).toHaveBeenCalledOnce();
    expect(image.mock.calls).toEqual([['/a.webp'], ['/b.webp'], ['/capa?v=1'], ['/c.webp']]);
  });
});

function method(
  id: string,
  paymentType: PaymentMethod['paymentType'],
  closingDay: number | null,
  dueDay: number | null,
): PaymentMethod {
  return {
    id,
    name: id,
    paymentType,
    institution: { id: 'banco', name: 'Banco', iconUrl: null, color: null },
    closingDay,
    dueDay,
    usageCount: 0,
  };
}

function routine(imageUrls: (string | null)[], coverUrl: string | null = null): Routine {
  return {
    id: 'rotina',
    name: 'Rotina',
    icon: null,
    coverUrl,
    seconds: 0,
    steps: imageUrls.map((imageUrl) => ({
      stretch: { imageUrl } as Stretch,
      measure: 'time',
      sides: 'both',
      target: 30,
      customTarget: false,
    })),
  };
}
