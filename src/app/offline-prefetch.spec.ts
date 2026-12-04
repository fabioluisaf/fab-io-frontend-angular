import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { EXPENSE_PAGE_SIZE, ExpensesApi } from './expenses/expenses-api';
import { PlannedGroupsApi } from './planned-groups/planned-groups-api';
import { OfflinePrefetch } from './offline-prefetch';
import { ForecastApi, ForecastMonth } from './planning/forecast-api';
import { RecurringApi } from './recurring/recurring-api';
import { Routine, Stretch } from './stretching/stretch';
import { StretchingApi } from './stretching/stretching-api';

describe('OfflinePrefetch', () => {
  const list = vi.fn();
  const loadMonth = vi.fn();
  const listPending = vi.fn();
  const listSuggestions = vi.fn();
  const image = vi.fn();
  const catalog = vi.fn();

  beforeEach(() => {
    list.mockReset().mockReturnValue(of({ items: [], hasNext: false }));
    loadMonth.mockReset().mockReturnValue(of({ expenses: [], pending: [] }));
    listPending.mockReset().mockReturnValue(of([]));
    listSuggestions.mockReset().mockReturnValue(throwError(() => new Error('fora do ar')));
    image.mockReset().mockReturnValue(of(new Blob()));
    catalog.mockReset().mockReturnValue(of([]));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ExpensesApi,
          useValue: {
            list,
            listPeriods: () => of([]),
            getMonthTotals: () => of({}),
            listPlanned: () => of([]),
          },
        },
        { provide: PlannedGroupsApi, useValue: { list: () => of([]) } },
        { provide: RecurringApi, useValue: { list: () => of([]), listPending, listSuggestions } },
        {
          provide: StretchingApi,
          useValue: {
            version: () => of('1.1.0'),
            areas: () => throwError(() => new Error('fora do ar')),
            catalog,
            routines: () =>
              of([routine(['/a.webp', null, '/b.webp']), routine(['/b.webp', '/c.webp'])]),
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

  it('should load the stretching catalog, the routines and each routine image once', () => {
    TestBed.inject(OfflinePrefetch).run();

    expect(catalog).toHaveBeenCalledOnce();
    expect(image.mock.calls).toEqual([['/a.webp'], ['/b.webp'], ['/c.webp']]);
  });
});

function routine(imageUrls: (string | null)[]): Routine {
  return {
    id: 'rotina',
    name: 'Rotina',
    seconds: 0,
    steps: imageUrls.map((imageUrl) => ({
      stretch: { imageUrl } as Stretch,
      measure: 'time',
      target: 30,
      customTarget: false,
    })),
  };
}
