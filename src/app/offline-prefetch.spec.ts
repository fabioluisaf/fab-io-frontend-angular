import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { EXPENSE_PAGE_SIZE, ExpensesApi } from './expenses/expenses-api';
import { PlannedGroupsApi } from './planned-groups/planned-groups-api';
import { OfflinePrefetch } from './offline-prefetch';
import { ForecastApi, ForecastMonth } from './planning/forecast-api';
import { RecurringApi } from './recurring/recurring-api';

describe('OfflinePrefetch', () => {
  const list = vi.fn();
  const loadMonth = vi.fn();
  const listPending = vi.fn();
  const listSuggestions = vi.fn();

  beforeEach(() => {
    list.mockReset().mockReturnValue(of({ items: [], hasNext: false }));
    loadMonth.mockReset().mockReturnValue(of({ expenses: [], pending: [] }));
    listPending.mockReset().mockReturnValue(of([]));
    listSuggestions.mockReset().mockReturnValue(throwError(() => new Error('fora do ar')));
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
});
