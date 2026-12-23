import { buildExpense } from '../expenses/testing/expense-builder';
import { planEntries } from '../planning/plan';
import { buildRecurring } from '../recurring/testing/recurring-builder';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import {
  calendarEntries,
  calendarMonth,
  calendarTotal,
  periodTitle,
  entriesByDate,
  undatedEntries,
} from './calendar';

registerLocaleData(localePt);

describe('calendar', () => {
  const today = '2026-12-19';
  const entries = calendarEntries(
    [
      buildExpense({ id: 'a', date: '2026-12-01', amount: 10, invoiceDueDate: '2027-01-18' }),
      buildExpense({
        id: 'b',
        date: '2026-12-01',
        amount: 100,
        installment: { number: 1, count: 3, purchaseId: 'compra', purchaseAmount: 300 },
      }),
      buildExpense({ id: 'c', date: '2026-11-30', amount: 7 }),
    ],
    planEntries(
      [
        buildExpense({ id: 'd', date: '2026-12-31', amount: 50, realized: false }),
        buildExpense({ id: 'e', date: null, invoiceDueDate: '2026-12-18', realized: false }),
      ],
      [{ recurring: buildRecurring({ amount: 20, estimated: true }), date: '2026-12-18' }],
    ),
    today,
  );

  it('should leave undated expenses out and mark what is planned or late', () => {
    expect(entries.map(({ key, state }) => [key, state])).toEqual([
      ['a', 'realized'],
      ['b', 'realized'],
      ['c', 'realized'],
      ['internet-2026-12-18', 'late'],
      ['d', 'planned'],
    ]);
  });

  it('should mark what is planned for today apart from what is late', () => {
    const planned = planEntries(
      [
        buildExpense({ id: 'f', date: today, realized: false }),
        buildExpense({ id: 'g', date: '2026-12-18', realized: false }),
      ],
      [],
    );

    const states = calendarEntries([], planned, today).map(({ key, state }) => [key, state]);

    expect(states).toEqual([
      ['g', 'late'],
      ['f', 'today'],
    ]);
  });

  it('should tell the recurring expenses apart, planned or already realized', () => {
    const realized = [
      buildExpense({ id: 'r', date: today, recurring: true }),
      buildExpense({ id: 's', date: today }),
    ];

    const marks = [...calendarEntries(realized, [], today), ...entries].map(
      ({ key, recurring }) => [key, recurring],
    );

    expect(marks).toEqual([
      ['r', true],
      ['s', false],
      ['a', false],
      ['b', false],
      ['c', false],
      ['internet-2026-12-18', true],
      ['d', false],
    ]);
  });

  it('should flag the days with a late planned expense or one for today', () => {
    const days = calendarMonth('2026-12', entriesByDate(entries)).days;
    const flagged = days.filter(({ needsAction }) => needsAction).map(({ date }) => date);

    expect(flagged).toEqual(['2026-12-18']);
  });

  it('should sum the month by the expense date, whatever the invoice is', () => {
    expect(calendarTotal(entries, '2026-12')).toEqual({
      realized: 310,
      total: 380,
      estimated: true,
    });
    expect(calendarTotal(entries, '2026-11')).toEqual({ realized: 7, total: 7, estimated: false });
  });

  it('should keep the undated planned expenses in the month of their invoice, in the total too', () => {
    const undated = undatedEntries(
      planEntries(
        [
          buildExpense({ id: 'e', date: null, invoiceDueDate: '2026-12-18', realized: false }),
          buildExpense({ id: 'h', date: null, invoiceDueDate: '2027-01-18', realized: false }),
          buildExpense({ id: 'm', date: null, plannedMonth: '2027-02', realized: false }),
          buildExpense({ id: 'd', date: '2026-12-31', realized: false }),
        ],
        [],
      ),
    );

    expect([...undated].map(([month, list]) => [month, list.map(({ key }) => key)])).toEqual([
      ['2026-12', ['e']],
      ['2027-01', ['h']],
      ['2027-02', ['m']],
    ]);
    expect(calendarTotal(entries, '2026-12', undated)).toEqual({
      realized: 310,
      total: 503.45,
      estimated: true,
    });
    expect(calendarTotal(entries, '2026', undated).total).toBeCloseTo(510.45);
  });

  it('should carry the colors of the institution and of the payment method', () => {
    expect(entries[0]).toMatchObject({
      institutionColor: '#820AD1',
      paymentColor: 'var(--payment-credito-border)',
    });
  });

  it('should keep the days of each month apart, aligned to the weekdays', () => {
    const [november, december] = ['2026-11', '2026-12'].map((month) =>
      calendarMonth(month, entriesByDate(entries)),
    );

    expect(november).toMatchObject({ month: '2026-11', firstColumn: 1 });
    expect(november.days).toHaveLength(30);
    expect(december).toMatchObject({ month: '2026-12', firstColumn: 3, weeks: 5 });
    expect(december.days).toHaveLength(31);
    expect(december.days[0]).toMatchObject({ date: '2026-12-01', startsMonth: true, total: 310 });
    expect(december.days[0].entries.map(({ key }) => key)).toEqual(['b', 'a']);
  });

  it('should number the weeks by the month of their middle day', () => {
    expect(periodTitle('week', '2026-11-29', 'pt-BR')).toBe('1ª semana de dezembro de 2026');
    expect(periodTitle('week', '2026-12-20', 'pt-BR')).toBe('4ª semana de dezembro de 2026');
    expect(periodTitle('week', '2026-12-27', 'pt-BR')).toBe('5ª semana de dezembro de 2026');
    expect(periodTitle('week', '2027-01-03', 'pt-BR')).toBe('1ª semana de janeiro de 2027');
    expect(periodTitle('week', '2026-09-27', 'pt-BR')).toBe('5ª semana de setembro de 2026');
  });
});
