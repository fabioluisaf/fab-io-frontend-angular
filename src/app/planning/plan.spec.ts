import { buildExpense } from '../expenses/testing/expense-builder';
import { PendingOccurrence } from '../recurring/recurring';
import { buildRecurring } from '../recurring/testing/recurring-builder';
import { groupNames, planDays, planEntries, planGroups, planMonths, totalUntil } from './plan';

function occurrence(date: string, overrides = {}): PendingOccurrence {
  return { recurring: buildRecurring(overrides), date, automatic: false };
}

describe('plan', () => {
  it('should mix planned expenses and pending occurrences ordered by month, dated first, then day and name', () => {
    const entries = planEntries(
      [
        buildExpense({
          id: 'sem-data',
          name: 'Presente',
          date: null,
          invoiceDueDate: '2026-12-10',
        }),
        buildExpense({ id: 'dia-8', name: 'Mercado', date: '2026-12-08' }),
        buildExpense({ id: 'novembro', name: 'Farmácia', date: '2026-11-30' }),
      ],
      [occurrence('2026-12-08', { name: 'Aluguel' }), occurrence('2026-12-03')],
    );

    expect(entries.map(({ key }) => key)).toEqual([
      'novembro',
      'internet-2026-12-03',
      'internet-2026-12-08',
      'dia-8',
      'sem-data',
    ]);
    expect(entries[4]).toMatchObject({ kind: 'expense', date: null, reference: '2026-12-10' });
  });

  it('should plan an installment by the purchase amount and an occurrence by the recurring amount', () => {
    const [installment, estimated] = planEntries(
      [
        buildExpense({
          amount: 50,
          installment: { number: 1, count: 3, purchaseId: 'compra', purchaseAmount: 150 },
        }),
      ],
      [occurrence('2026-12-20', { amount: 80, estimated: true })],
    );

    expect(installment).toMatchObject({ amount: 150, estimated: false });
    expect(estimated).toMatchObject({ kind: 'occurrence', amount: 80, estimated: true });
  });

  it('should group entries by day, with undated ones in their own day, and mark where each month starts', () => {
    const entries = planEntries(
      [
        buildExpense({ id: 'a', date: '2026-11-30' }),
        buildExpense({ id: 'b', name: 'Padaria', date: '2026-12-02' }),
        buildExpense({ id: 'c', name: 'Uber', date: '2026-12-02' }),
        buildExpense({ id: 'd', date: null, invoiceDueDate: '2026-12-15' }),
      ],
      [],
    );

    expect(
      planDays(entries).map(({ key, month, startsMonth, entries: dayEntries }) => [
        key,
        month,
        startsMonth,
        dayEntries.length,
      ]),
    ).toEqual([
      ['2026-11-30', '2026-11', true, 1],
      ['2026-12-02', '2026-12', true, 2],
      ['2026-12-sem-data', '2026-12', false, 1],
    ]);
  });

  it('should total each month, remembering where it starts and whether it has estimates', () => {
    const entries = planEntries(
      [buildExpense({ amount: 10, date: '2026-11-30' })],
      [
        occurrence('2026-12-05', { amount: 20, estimated: true }),
        occurrence('2026-12-06', { amount: 5 }),
      ],
    );

    expect(planMonths(entries)).toEqual([
      { month: '2026-11', offset: 0, total: 10, estimated: false },
      { month: '2026-12', offset: 1, total: 25, estimated: true },
    ]);
  });

  it('should sum what is planned up to a date, inclusive', () => {
    const entries = planEntries(
      [
        buildExpense({ amount: 10, date: '2026-12-01' }),
        buildExpense({ amount: 7, date: '2026-12-09' }),
      ],
      [occurrence('2026-12-05', { amount: 20 })],
    );

    expect(totalUntil(entries, '2026-12-05')).toBe(30);
    expect(totalUntil(entries, '2026-11-30')).toBe(0);
  });

  it('should list group names once, sorted ignoring case and accents', () => {
    expect(
      groupNames([
        { group: 'patins' },
        { group: null },
        { group: 'Assinaturas' },
        { group: 'patins' },
        { group: 'Ônibus' },
      ]),
    ).toEqual(['Assinaturas', 'Ônibus', 'patins']);
  });

  it('should group recurring by name with the monthly cost, ungrouped last and empty groups left out', () => {
    const groups = planGroups([
      buildRecurring({ id: 'a', group: 'Casa', amount: 120 }),
      buildRecurring({ id: 'b', group: 'Casa', amount: 12, frequency: 'ANUAL', estimated: true }),
      buildRecurring({ id: 'c', group: null, amount: 30 }),
      buildRecurring({ id: 'd', group: 'Fim', estimated: true, nextDate: null }),
    ]);

    expect(groups.map(({ name, monthly, estimated }) => ({ name, monthly, estimated }))).toEqual([
      { name: 'Casa', monthly: 121, estimated: true },
      { name: 'Fim', monthly: 0, estimated: false },
      { name: null, monthly: 30, estimated: false },
    ]);
  });
});
