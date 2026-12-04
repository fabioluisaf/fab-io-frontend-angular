import { buildExpense } from '../expenses/testing/expense-builder';
import { buildRecurring } from '../recurring/testing/recurring-builder';
import { forecastSections } from './forecast-sections';

describe('forecastSections', () => {
  it('should split the month into realized, installments, planned and recurring', () => {
    const sections = forecastSections(
      [
        buildExpense({ id: 'feito', date: '2026-12-02' }),
        buildExpense({
          id: 'parcela',
          installment: { number: 2, count: 3, purchaseId: 'compra', purchaseAmount: 300 },
        }),
        buildExpense({ id: 'sem-data', realized: false, date: null }),
        buildExpense({ id: 'com-data', realized: false, date: '2026-12-20' }),
      ],
      [
        { recurring: buildRecurring({ amount: 50 }), date: '2026-12-05', automatic: true },
        {
          recurring: buildRecurring({ id: 'luz', amount: 80 }),
          date: '2026-12-05',
          automatic: false,
        },
      ],
    );

    expect(sections.realized.count).toBe(1);
    expect(
      sections.installments.groups.flatMap(({ entries }) => entries.map(({ key }) => key)),
    ).toEqual(['parcela']);
    expect(sections.planned.count).toBe(2);
    expect(sections.planned.groups.map(({ title, date }) => ({ title, date }))).toEqual([
      { title: 'Sem data definida', date: null },
      { title: null, date: '2026-12-20' },
    ]);
    expect(sections.recurring).toEqual({
      count: 2,
      groups: [
        {
          key: '2026-12-05',
          title: null,
          date: '2026-12-05',
          entries: [
            expect.objectContaining({ key: 'internet-2026-12-05', amount: 50, expense: null }),
            expect.objectContaining({ key: 'luz-2026-12-05', amount: 80, expense: null }),
          ],
        },
      ],
    });
  });

  it('should return empty sections when there is nothing', () => {
    const sections = forecastSections([], []);

    expect(Object.values(sections)).toEqual([
      { count: 0, groups: [] },
      { count: 0, groups: [] },
      { count: 0, groups: [] },
      { count: 0, groups: [] },
    ]);
  });
});
