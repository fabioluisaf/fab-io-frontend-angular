import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { DataChanges } from '../core/data-changes';
import { Expense } from '../expenses/expense';
import { ExpensesApi } from '../expenses/expenses-api';
import { buildExpense } from '../expenses/testing/expense-builder';
import { RecurringApi } from '../recurring/recurring-api';
import { buildRecurring } from '../recurring/testing/recurring-builder';
import { PlanningAttention } from './planning-attention';

describe('PlanningAttention', () => {
  let planned: Expense[];
  const listPending = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 1), toFake: ['Date'] });
    planned = ['2026-11-27', '2026-12-01', '2026-12-05', null].map((date, index) =>
      buildExpense({ id: `${index}`, date, realized: false }),
    );
    listPending.mockReset().mockReturnValue(
      of([
        { recurringId: 'internet', date: '2026-11-10', automatic: false },
        { recurringId: 'internet', date: '2026-12-01', automatic: false },
        { recurringId: 'internet', date: '2026-12-01', automatic: true },
      ]),
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: ExpensesApi, useValue: { listPlanned: () => of(planned) } },
        {
          provide: RecurringApi,
          useValue: { list: () => of([buildRecurring()]), listPending },
        },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  async function settle(): Promise<void> {
    for (let step = 0; step < 3; step++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  it('should gather the recurring dates and the planned expenses of today or late', async () => {
    const attention = TestBed.inject(PlanningAttention);
    await settle();

    expect(listPending).toHaveBeenCalledWith('2017-12-01', '2026-12-01', 'atrasados');
    expect(attention.occurrences().map(({ date }) => date)).toEqual(['2026-11-10', '2026-12-01']);
    expect([attention.recurringCount(), attention.onceCount(), attention.total()]).toEqual([
      2, 2, 4,
    ]);
    expect(attention.entries().map(({ kind, date }) => `${kind} ${date}`)).toEqual([
      'occurrence 2026-11-10',
      'expense 2026-11-27',
      'occurrence 2026-12-01',
      'expense 2026-12-01',
    ]);
  });

  it('should follow the changes and the current day', async () => {
    const attention = TestBed.inject(PlanningAttention);
    await settle();

    vi.setSystemTime(new Date(2026, 11, 2));
    TestBed.inject(DataChanges).recurringSaved();
    await settle();

    expect(listPending).toHaveBeenLastCalledWith('2017-12-01', '2026-12-02', 'atrasados');
    expect([attention.recurringCount(), attention.onceCount()]).toEqual([3, 2]);
  });
});
